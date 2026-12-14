import "server-only";
import {randomUUID} from "node:crypto";
import {ApiError, database, transaction} from "@/lib/neon/server";
import {getMedia, promoteMedia} from "./media";
import {definitions, mediaIds, payloadSchema, type ContentEntry, type ContentKind, type Payload} from "./model";

// All content and media writes share this transaction lock. In particular, media
// cannot be deleted between reference validation and saving a new draft.
export const cmsWrite: typeof transaction = action => transaction(async client => {
  await client.query("select pg_advisory_xact_lock(720535)");
  return action(client);
});

export async function createEntry(kind: ContentKind, draft: Payload) {
  return cmsWrite(async client => {
    const id = definitions[kind].singleton ? kind : randomUUID();
    const ids = mediaIds(draft);
    if ((await getMedia(ids, client)).length !== ids.length) {
      throw new ApiError("Some media could not be found. Select the files again.");
    }
    const {rows: [entry]} = await client.query<ContentEntry>(`
      insert into public.content_entries (id, kind, position, draft)
      select $1, $2, coalesce(max(position) + 1, 0), $3
      from public.content_entries where kind = $2
      on conflict (id) do nothing returning *
    `, [id, kind, draft]);
    if (!entry) throw new ApiError("This entry already exists.", 409);
    return entry;
  });
}

export async function getEntry(id: string) {
  return (await database().query<ContentEntry>("select * from public.content_entries where id = $1 and kind <> 'achievement'", [id])).rows[0];
}

export async function changeEntry(
  id: string, expected: string, action: "save" | "publish" | "unpublish", draft?: unknown,
) {
  return cmsWrite(async client => {
    const {rows: [current]} = await client.query<ContentEntry>(
      `select e.*, p.published_at from public.content_entries e
       left join public.content_publications p using (id) where e.id = $1 and e.kind <> 'achievement' for update of e`, [id]);
    if (!current) throw new ApiError("Content not found.", 404);
    if (current.updated_at !== expected) throw new ApiError("Content changed. Reload and try again.", 409);

    let entry = current;
    if (action === "save" || (action === "publish" && draft !== undefined)) {
      const next = payloadSchema(current.kind).parse(draft);
      const ids = mediaIds(next);
      if (action === "save" && (await getMedia(ids, client)).length !== ids.length) {
        throw new ApiError("Some media could not be found.");
      }
      const {rows} = await client.query<ContentEntry>(`update public.content_entries
        set draft = $2, updated_at = clock_timestamp() where id = $1 and draft <> $2::jsonb returning *`, [id, next]);
      entry = rows[0] ?? current;
    }
    let publishedAt = current.published_at ?? null;
    if (action === "unpublish") {
      await client.query("delete from public.content_publications where id = $1", [id]);
      publishedAt = null;
    }
    if (action === "publish") {
      const payload = payloadSchema(entry.kind).parse(entry.draft);
      await promoteMedia(client, mediaIds(payload));
      const {rows: [publication]} = await client.query<{published_at: string}>(`insert into public.content_publications (id, kind, position, payload)
        values ($1, $2, $3, $4) on conflict (id) do update set
        kind = excluded.kind, position = excluded.position, payload = excluded.payload,
        published_at = clock_timestamp() returning published_at`, [id, entry.kind, entry.position, payload]);
      publishedAt = publication.published_at;
    }
    return {...entry, published_at: publishedAt};
  });
}

export async function deleteEntry(id: string) {
  return cmsWrite(async client => {
    const {rows: [entry]} = await client.query<Pick<ContentEntry, "kind">>(
      "select kind from public.content_entries where id = $1 and kind <> 'achievement'", [id]);
    if (!entry) throw new ApiError("Content not found.", 404);
    if (definitions[entry.kind].singleton) throw new ApiError("Profile and settings can only be edited.");
    await client.query("delete from public.content_entries where id = $1", [id]);
  });
}

export function reorderEntries(kind: ContentKind, ids: string[], publish: boolean) {
  return cmsWrite(async client => {
    type OrderEntry = Pick<ContentEntry, "id" | "position" | "updated_at">;
    const {rows: existing} = await client.query<OrderEntry>(
      "select id, position, updated_at from public.content_entries where kind = $1", [kind]);
    const unique = new Set(ids);
    if (ids.length !== existing.length || unique.size !== ids.length || existing.some(row => !unique.has(row.id))) {
      throw new ApiError("The list changed. Reload and try again.", 409);
    }
    const {rows: changed} = await client.query<OrderEntry>(`update public.content_entries e
      set position = ordered.n - 1, updated_at = clock_timestamp()
      from unnest($1::text[]) with ordinality as ordered(id, n)
      where e.id = ordered.id and e.position <> ordered.n - 1
      returning e.id, e.position, e.updated_at`, [ids]);
    if (publish) await client.query(`update public.content_publications p set position = ordered.n - 1
      from unnest($1::text[]) with ordinality as ordered(id, n)
      where p.id = ordered.id and p.position <> ordered.n - 1`, [ids]);
    const byId = new Map(existing.map(row => [row.id, row]));
    for (const row of changed) byId.set(row.id, row);
    return ids.map(id => byId.get(id)!);
  });
}
