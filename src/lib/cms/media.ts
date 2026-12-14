import "server-only";
import type {PoolClient} from "pg";
import {ApiError, database} from "@/lib/neon/server";
import {mapStrings} from "./model";

export type Media = {
  id: string; name: string; mime: string; size: string;
  private_path: string; public_path: string | null; created_at: string;
};
export const adminMediaUrl = (id: string) => `/api/alvin-ganteng/media/${id}/`;
const publicMediaUrl = (id: string) => `/api/portfolio-media/${id}/`;
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function getMedia(ids: string[], client?: PoolClient): Promise<Media[]> {
  const uuidIds = ids.filter(id => uuidPattern.test(id));
  if (!uuidIds.length) return [];
  return (await (client ?? database()).query<Media>(
    "select * from public.portfolio_media where id = any($1::uuid[])", [uuidIds])).rows;
}

export function resolveMedia<T>(value: T, ids: Iterable<string>, preview = false, bundledUrls?: Record<string, string>): T {
  const available = new Set(ids);
  return mapStrings(value, text => {
    if (!text.startsWith("media:")) return text;
    const id = text.slice(6);
    if (!available.has(id)) return "";
    return preview ? adminMediaUrl(id) : bundledUrls?.[id] ?? publicMediaUrl(id);
  });
}

export async function promoteMedia(client: PoolClient, ids: string[]) {
  if (!ids.length) return;
  if (ids.some(id => !uuidPattern.test(id))) throw new ApiError("Some media could not be found. Select the files again.");
  const {rows: [counts]} = await client.query<{matched: number; pending: number; promoted: number}>(`
    with selected as (
      select private_path, public_path from public.portfolio_media where id = any($1::uuid[])
    ), copied as (
      insert into public.portfolio_media_objects (bucket, path, body)
      select 'portfolio-public', f.path, f.body from selected s
      join public.portfolio_media_objects f on f.bucket = 'portfolio-media' and f.path = s.private_path
      where s.public_path is null
      returning path
    ), promoted as (
      update public.portfolio_media m set public_path = c.path
      from copied c where m.private_path = c.path returning m.id
    )
    select (select count(*)::int from selected) as matched,
           (select count(*)::int from selected where public_path is null) as pending,
           (select count(*)::int from promoted) as promoted
  `, [ids]);
  if (counts.matched !== ids.length) throw new ApiError("Some media could not be found. Select the files again.");
  if (counts.pending !== counts.promoted) throw new ApiError("The file could not be published.", 503);
}

export async function readMediaFile(id: string, published = false) {
  const {rows: [file]} = await database().query<{body: Buffer; mime: string}>(`
    select f.body, m.mime
    from public.portfolio_media m
    join public.portfolio_media_objects f
      on f.bucket = case when $2 then 'portfolio-public' else 'portfolio-media' end
      and f.path = case when $2 then m.public_path else m.private_path end
    where m.id = $1
  `, [id, published]);
  return file;
}

const renderableMimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/svg+xml", "application/pdf"]);

export function mediaResponse(body: Buffer, mime: string, isPublic = false) {
  const type = renderableMimeTypes.has(mime) ? mime : "application/octet-stream";
  const bytes = body.buffer instanceof ArrayBuffer
    ? new Uint8Array(body.buffer, body.byteOffset, body.byteLength)
    : new Uint8Array(body);
  let offset=0;
  const stream=new ReadableStream<Uint8Array>({pull(controller){
    if(offset>=bytes.length){controller.close();return;}
    const end=Math.min(offset+64*1024,bytes.length);
    controller.enqueue(bytes.subarray(offset,end));offset=end;
  }});
  return new Response(stream, {headers: {
    "Content-Type": type,
    "Content-Length": String(body.length),
    "Cache-Control": isPublic ? "public, max-age=300, s-maxage=300" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
    ...(type === "application/octet-stream" && {"Content-Disposition": "attachment"}),
    ...(type === "image/svg+xml" && {
      "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'",
    }),
  }});
}
