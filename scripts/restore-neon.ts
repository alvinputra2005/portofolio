import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {gunzipSync} from "node:zlib";
import {loadEnvConfig} from "@next/env";
import {unzipSync} from "fflate";
import {Client} from "pg";
import {mediaIds} from "../src/lib/cms/model";

const tables = {
  content_entries: ["id", "kind", "position", "draft", "updated_at"],
  content_publications: ["id", "kind", "position", "payload", "published_at"],
  mockup_designs: ["id", "project_id", "design", "updated_at"],
  portfolio_media: ["id", "name", "mime", "size", "private_path", "public_path", "created_at"],
} as const;

type Row = Record<string, string | null>;
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

function copyValue(value: string): string | null {
  if (value === "\\N") return null;
  const escaped: Record<string, string> = {b: "\b", f: "\f", n: "\n", r: "\r", t: "\t", v: "\v"};
  return value.replace(/\\([bfnrtv\\]|[0-7]{1,3}|x[0-9a-fA-F]{1,2}|.)/g, (_, c: string) => {
    if (c in escaped) return escaped[c];
    if (c.startsWith("x") && c.length > 1) return String.fromCharCode(parseInt(c.slice(1), 16));
    if (/^[0-7]+$/.test(c)) return String.fromCharCode(parseInt(c, 8));
    return c;
  });
}

function readTables(dump: string) {
  const result = new Map<string, Row[]>();
  for (const block of dump.matchAll(/^COPY ([\w.]+) \(([^\n]+)\) FROM stdin;\r?\n([\s\S]*?)^\\\.\r?$/gm)) {
    const [, table, header, data] = block;
    assert(!result.has(table), "Duplicate COPY block.");
    const columns = header.split(", ").map(column => column.replace(/^"|"$/g, ""));
    const lines = data.replace(/\r?\n$/, "");
    result.set(table, lines ? lines.split(/\r?\n/).map(line => {
      const values = line.split("\t");
      assert.equal(values.length, columns.length, "Unexpected COPY row shape.");
      return Object.fromEntries(columns.map((column, index) => [column, copyValue(values[index])]));
    }) : []);
  }
  return result;
}

async function readBackup(dumpPath: string, zipPath: string) {
  const [dumpFile, archive] = await Promise.all([readFile(dumpPath), readFile(zipPath)]);
  const backup = readTables(gunzipSync(dumpFile).toString("utf8"));
  const required = (table: string) => {
    const rows = backup.get(table);
    assert(rows, `COPY block missing for ${table}.`);
    return rows;
  };
  for (const [table, rows] of backup) {
    if (table.startsWith("public.") && !Object.hasOwn(tables, table.slice(7)) && rows.length) {
      throw new Error("The backup contains additional public data. Review its tables before importing.");
    }
  }
  assert(!required("auth.users").length && !required("public.portfolio_admins").length,
    "The backup contains auth accounts that need a separate migration.");

  const rows = Object.fromEntries(Object.entries(tables).map(([table, columns]) => {
    const rows = required(`public.${table}`);
    assert(rows.every(row => columns.every(column => Object.hasOwn(row, column))), "Unexpected table shape.");
    return [table, rows];
  }));
  const files = new Map<string, Uint8Array>();
  for (const [name, bytes] of Object.entries(unzipSync(archive))) {
    if (name.endsWith("/")) continue;
    const match = /^(?:[a-z0-9]{20}\/)?(portfolio-media|portfolio-public)\/(.+)$/.exec(name);
    assert(match && !match[2].split("/").some(part => !part || part === "." || part === ".." || part.includes("\\")),
      "Unexpected path in the Storage ZIP.");
    const key = `${match[1]}/${match[2]}`;
    assert(!files.has(key) && bytes.length > 0, "Duplicate or empty Storage object.");
    files.set(key, bytes);
  }
  const objects = required("storage.objects");
  assert.equal(files.size, objects.length, "Storage ZIP and database object counts differ.");
  const keys = new Set<string>();
  for (const object of objects) {
    const key = `${object.bucket_id}/${object.name}`;
    const bytes = files.get(key);
    const metadata = JSON.parse(object.metadata || "{}") as {size?: number};
    assert(bytes && !keys.has(key), "Storage object missing or duplicated.");
    assert.equal(bytes.length, metadata.size, "Storage object size differs from the backup metadata.");
    keys.add(key);
  }
  for (const media of rows.portfolio_media) {
    const bytes = files.get(`portfolio-media/${media.private_path}`);
    assert.equal(bytes?.length, Number(media.size), "Private media file is missing or the size differs.");
    if (media.public_path) assert(files.has(`portfolio-public/${media.public_path}`), "Public copy missing.");
  }
  const references = new Set(rows.portfolio_media.map(row => row.id));
  for (const [table, field] of [["content_entries", "draft"], ["content_publications", "payload"], ["mockup_designs", "design"]]) {
    assert(rows[table].every(row => mediaIds(JSON.parse(row[field]!)).every(id => references.has(id))),
      "Content references a media ID missing from the backup.");
  }
  return {rows, objects, files};
}

async function main() {
  const [mode, dumpPath, zipPath] = process.argv.slice(2);
  assert((mode === "--check" || mode === "--execute" || mode === "--verify") && dumpPath && zipPath,
    "Use --check, --execute, or --verify followed by the database .gz and Storage .zip paths.");
  const {rows, objects, files} = await readBackup(dumpPath, zipPath);
  console.log("Backup validated:", Object.fromEntries(Object.entries(rows).map(([key, values]) => [key, values.length])),
    `${files.size} Storage objects, ${[...files.values()].reduce((size, bytes) => size + bytes.length, 0)} bytes.`);
  if (mode === "--check") return;

  loadEnvConfig(process.cwd());
  const env = process.env.DATABASE_URL_UNPOOLED;
  const url = env && new URL(env);
  assert(url && /\.neon\.tech$/.test(url.hostname) && !url.hostname.includes("-pooler."),
    "DATABASE_URL_UNPOOLED must point to a direct Neon connection.");
  const client = new Client({connectionString: env, connectionTimeoutMillis: 12000});
  await client.connect();
  try {
    if (mode === "--execute") {
      await client.query("begin");
      await client.query("select pg_advisory_xact_lock(720535)");
      await client.query(await readFile("neon/schema.sql", "utf8"));
      for (const table of [...Object.keys(tables), "portfolio_media_objects"]) {
        const {rows: [existing]} = await client.query(`select exists(select 1 from public.${table}) as found`);
        assert(!existing.found, "Destination already has content. Import canceled to preserve existing data.");
      }
      for (const [table, columns] of Object.entries(tables)) {
        const parameters = columns.map((_, index) => `$${index + 1}`).join(", ");
        for (const row of rows[table]) {
          await client.query(`insert into public.${table} (${columns.map(c => `"${c}"`).join(", ")}) values (${parameters})`,
            columns.map(column => row[column]));
        }
      }
      for (const object of objects) {
        const bytes = files.get(`${object.bucket_id}/${object.name}`)!;
        await client.query("insert into public.portfolio_media_objects (bucket, path, body) values ($1, $2, $3)",
          [object.bucket_id, object.name, Buffer.from(bytes)]);
      }
    } else {
      await client.query("begin isolation level repeatable read read only");
    }
    for (const [table, columns] of Object.entries(tables)) {
      const data = rows[table].map(row => Object.fromEntries(columns.map(column => [column,
        ["draft", "payload", "design"].includes(column) ? JSON.parse(row[column]!) : row[column]])));
      const selection = columns.map(column => `"${column}"`).join(", ");
      const {rows: [comparison]} = await client.query(`
        with source as (select ${selection} from jsonb_populate_recordset(null::public.${table}, $1)),
             target as (select ${selection} from public.${table})
        select not exists (
          (select * from source except all select * from target)
          union all
          (select * from target except all select * from source)
        ) as identical
      `, [JSON.stringify(data)]);
      assert(comparison.identical, `Restored table differs from backup: ${table}.`);
    }
    const {rows: imported} = await client.query<{bucket: string; path: string; hash: string}>(
      "select bucket, path, encode(sha256(body), 'hex') as hash from public.portfolio_media_objects");
    assert.equal(imported.length, files.size);
    for (const row of imported) assert.equal(row.hash, sha256(files.get(`${row.bucket}/${row.path}`)!));
    await client.query("commit");
    console.log(mode === "--execute" ? "Neon restore committed and verified." : "Neon restore verified.");
    console.log("All table rows matched the source. Every Storage object matched its source SHA-256.");
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

main().catch(error => {
  // Database errors can include restored values. Report only the code.
  console.error(error instanceof assert.AssertionError ? error.message : `Restore failed (${error.code || error.name || "unknown"}).`);
  process.exitCode = 1;
});
