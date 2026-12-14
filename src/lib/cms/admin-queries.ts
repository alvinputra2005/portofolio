import "server-only";
import {database, databaseError} from "@/lib/neon/server";
import {adminMediaUrl} from "./media";
import {mediaIds, type ContentKind, type ContentEntry} from "./model";

export async function readAdminEntries(kind?: ContentKind) {
  try {
    const {rows: entries} = await database().query<ContentEntry>(`
      select e.*, p.published_at
      from public.content_entries e left join public.content_publications p using (id)
      where e.kind <> 'achievement' ${kind ? "and e.kind = $1" : ""}
      order by e.position, e.id
    `, kind ? [kind] : []);
    const mediaUrls = Object.fromEntries(mediaIds(entries).map(id => [`media:${id}`, adminMediaUrl(id)]));
    return {entries, mediaUrls};
  } catch (error) {
    throw databaseError(error);
  }
}
