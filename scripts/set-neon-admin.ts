import {readFileSync} from "node:fs";
import {loadEnvConfig} from "@next/env";
import {Client} from "pg";
import {z} from "zod";
import {hashPassword} from "../src/lib/admin/password";

async function main() {
  loadEnvConfig(process.cwd());
  const email = z.email().parse(process.argv[2]).toLowerCase();
  if (process.stdin.isTTY) throw new Error("Provide the password through stdin.");
  const password = readFileSync(0, "utf8").replace(/\r?\n$/, "");
  if (password.length < 12 || password.length > 512) throw new Error("Password requires 12–512 characters.");
  if (!process.env.DATABASE_URL_UNPOOLED) throw new Error("Set DATABASE_URL_UNPOOLED.");
  const client = new Client({connectionString: process.env.DATABASE_URL_UNPOOLED, connectionTimeoutMillis: 12000});
  await client.connect();
  try {
    await client.query(`with account as (
      insert into public.portfolio_admins (email, password_hash) values ($1, $2)
      on conflict (email) do update set password_hash = excluded.password_hash
      returning user_id
    ) delete from public.portfolio_admin_sessions where user_id in (select user_id from account)`,
    [email, await hashPassword(password)]);
    console.log("Admin Neon siap. Sesi lama untuk akun ini dicabut.");
  } finally {
    await client.end();
  }
}
main().catch(() => {
  console.error("Admin gagal disiapkan. Periksa koneksi, email, dan password (12–512 karakter melalui stdin).");
  process.exitCode = 1;
});
