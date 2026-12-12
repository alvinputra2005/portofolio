import "server-only";
import {createHash, randomBytes} from "node:crypto";
import {cookies, headers} from "next/headers";
import {cache} from "react";
import {ApiError, database, databaseConfigured, databaseError, transaction} from "@/lib/neon/server";
import {localAdminAllowed} from "./local-access";
import {verifyPassword} from "./password";

const sessionCookie = "portfolio_admin_session";
const sessionSeconds = 8 * 60 * 60;
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
type Admin = {id: string; email?: string};

export async function localAdminRequest() {
  const request = await headers();
  return localAdminAllowed({
    enabled: process.env.LOCAL_ADMIN_NO_AUTH,
    nodeEnv: process.env.NODE_ENV,
    host: request.get("host"),
    forwardedHost: request.get("x-forwarded-host"),
    forwardedFor: request.get("x-forwarded-for"),
  });
}

export const requireAdmin = cache(async (): Promise<Admin> => {
  if (!databaseConfigured()) throw new ApiError("Neon database is not configured.", 503);
  if (await localAdminRequest()) return {id: "local-development"};
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) throw new ApiError("Sign in to continue.", 401);
  const {rows: [admin]} = await database().query<Admin>(`
    select a.user_id as id, a.email
    from public.portfolio_admin_sessions s
    join public.portfolio_admins a using (user_id)
    where s.token_hash = $1 and s.expires_at > now()
  `, [tokenHash(token)]).catch(error => { throw databaseError(error); });
  if (!admin) throw new ApiError("Sign in to continue.", 401);
  return admin;
});

export async function signIn(email: string, password: string) {
  const {rowCount} = await database().query(`
    insert into public.portfolio_login_limit as l (id, starts_at, attempts)
    values (true, now(), 1)
    on conflict (id) do update set
      starts_at = case when l.starts_at <= now() - interval '15 minutes' then now() else l.starts_at end,
      attempts = case when l.starts_at <= now() - interval '15 minutes' then 1 else l.attempts + 1 end
    where l.starts_at <= now() - interval '15 minutes' or l.attempts < 20
  `);
  if (!rowCount) throw new ApiError("Too many sign-in attempts. Try again later.", 429);

  const {rows: [admin]} = await database().query<{user_id: string; password_hash: string}>(
    "select user_id, password_hash from public.portfolio_admins where email = $1", [email.toLowerCase()]);
  const verified = await verifyPassword(password, admin?.password_hash);
  if (!verified || !admin) throw new ApiError("Incorrect email or password.", 401);

  const token = randomBytes(32).toString("hex");
  await transaction(async client => {
    // Keep a concurrent credential reset from issuing a session with the previous password.
    const {rowCount} = await client.query(`select 1 from public.portfolio_admins
      where user_id = $1 and password_hash = $2 for update`, [admin.user_id, admin.password_hash]);
    if (!rowCount) throw new ApiError("Incorrect email or password.", 401);
    await client.query("delete from public.portfolio_admin_sessions where expires_at <= now()");
    await client.query(`insert into public.portfolio_admin_sessions (token_hash, user_id, expires_at)
      values ($1, $2, now() + make_interval(secs => $3))`, [tokenHash(token), admin.user_id, sessionSeconds]);
    await client.query("delete from public.portfolio_login_limit");
  });
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: sessionSeconds,
  });
}

export async function signOut() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  if (databaseConfigured() && token && /^[a-f0-9]{64}$/.test(token)) {
    await database().query("delete from public.portfolio_admin_sessions where token_hash = $1", [tokenHash(token)]);
  }
  cookieStore.delete(sessionCookie);
}
