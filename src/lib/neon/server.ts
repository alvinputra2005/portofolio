import "server-only";
import {Pool, types, type PoolClient} from "pg";

export class ApiError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

let pool: Pool | undefined;
export const databaseConfigured = () => Boolean(process.env.DATABASE_URL?.trim());

export function database() {
  if (!databaseConfigured()) throw new ApiError("Set DATABASE_URL to connect to Neon.", 503);
  // Preserve microseconds when timestamps are round-tripped as optimistic lock tokens.
  pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 7000,
    idleTimeoutMillis: 60000,
    max: 5,
    types: {
      getTypeParser: (oid, format) => oid === types.builtins.TIMESTAMPTZ && format !== "binary"
        ? (value: string) => value.replace(" ", "T").replace(/(?:\.(\d+))?\+00$/, (_, fraction = "") => `.${fraction.padEnd(6, "0")}Z`)
        : types.getTypeParser(oid, format),
    },
  }).on("error", () => console.warn("Koneksi idle database Neon terputus."));
  return pool;
}

export async function transaction<T>(action: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await database().connect();
  try {
    await client.query("begin");
    const value = await action(client);
    await client.query("commit");
    return value;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

const transientConnectionCodes = new Set([
  "08000", "08001", "08003", "08006", "08007", "53300", "57P01", "57P02", "57P03",
  "ECONNREFUSED", "ECONNRESET", "EAI_AGAIN", "EHOSTUNREACH", "ENETUNREACH", "EPIPE", "ETIMEDOUT",
]);
const transientConnectionMessages = new Set([
  "timeout exceeded when trying to connect",
  "Connection terminated due to connection timeout",
  "Connection terminated unexpectedly",
]);

export function isTransientDatabaseError(error: unknown) {
  const code = (error as {code?: unknown} | null)?.code;
  return typeof code === "string" && transientConnectionCodes.has(code) ||
    error instanceof Error && transientConnectionMessages.has(error.message);
}

// Use only for reads or writes that can safely be repeated after an uncertain commit.
export async function retryDatabaseConnection<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (!isTransientDatabaseError(error)) throw error;
    await new Promise(resolve => setTimeout(resolve, 200));
    return action();
  }
}

export function databaseError(error: unknown) {
  const code = (error as {code?: unknown} | null)?.code;
  if (code === "42P01" || code === "42703") {
    return new ApiError("The Neon content schema is missing. Check the import.", 503);
  }
  return new ApiError("Could not load Neon data. Check the connection and try again.", 503);
}
