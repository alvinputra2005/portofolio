import {requireAdmin} from "@/lib/admin/server";
import {database} from "@/lib/neon/server";
import {getMedia, resolveMedia} from "@/lib/cms/media";
import {mediaIds, type Publication} from "@/lib/cms/model";
import {ContentProvider} from "@/components/content-provider";
import Link from "next/link";
import {Portfolio} from "@/components/portfolio";

export default async function Page() {
  await requireAdmin();
  const {rows} = await database().query<Publication>(
    "select id, kind, position, draft as payload from public.content_entries order by position, id");
  const media = await getMedia(mediaIds(rows));
  const entries = resolveMedia(rows, media.map(row => row.id), true);
  return <>
    <div className="admin-preview-banner">Draft preview · administrators only <Link href="/alvin-ganteng">Back to studio</Link></div>
    <ContentProvider rows={entries}><Portfolio/></ContentProvider>
  </>;
}
