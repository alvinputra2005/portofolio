import "server-only";
import { cache } from "react";
import {unstable_cache} from "next/cache";
import { database, databaseConfigured } from "@/lib/neon/server";
import { initialPublications } from "./initial";
import { resolveMedia } from "./media";
import type { Publication } from "./model";
import {PUBLIC_CONTENT_TAG} from "./public-cache";
import bundledMedia from "@/data/bundled-media.json";

// Some CMS images also ship with the site. Match the published bytes so a
// replacement selected in the CMS continues to use its own image URL.
const bundledImages = [
  ...bundledMedia,
  {url: "/images/alvin-hero-framed.webp", size: 89006, hash: "833f8005f00d6031369b3aa338e7a9347ee187c772cee9c567c0f32d06fe0725"},
  {url: "/images/alvin-about-seated-v2.webp", size: 92158, hash: "14d747e7395587a252b0c3070a3ed234d13d3e467780db2c574cacecff41e08e"},
  {url: "/images/alvin-id-artwork.webp", size: 124494, hash: "9392bcea29ba13e3e671184323d267392452c0d49bcdd2a6f8794290ab6fde28"},
  {url: "/images/logo-um-144.webp", size: 176906, hash: "ebaf7d0774b362689d057a79b3b08656b674af69148ae35d881afba8687bccf0"},
  {url: "/images/experience/asprak-basdat.jpeg", size: 100129, hash: "f422b9e3590e6e6b05291df5ff56f71f207061149ba3233b098efd975dc63191"},
  {url: "/images/experience/asprak-alpro.jpeg", size: 111697, hash: "6b541e2c354240085bd8995f8889e037ff27f85a222694234399f4b87c12f7e4"},
  {url: "/images/experience/sistem-informasi/asprak-si-4.jpeg", size: 114366, hash: "8e55c9b980647ab5f22563e6fe8af9d7686d0a3c0c5bce0c5b5bc7896d975887"},
];
const bundledImageManifest = JSON.stringify(bundledImages);

async function loadPublications(): Promise<Publication[]> {
  const {rows: [snapshot]} = await database().query<{
    publications: Publication[];
    media_ids: string[];
    bundled_urls: Record<string, string>;
  }>(`
    select coalesce(jsonb_agg(p order by p.position, p.id), '[]'::jsonb) as publications,
           array(select id from public.portfolio_media where public_path is not null) as media_ids,
           coalesce((
             select jsonb_object_agg(m.id, asset.url)
             from jsonb_to_recordset($1::jsonb) as asset(url text, size bigint, hash text)
             join public.portfolio_media m on m.size = asset.size
             join public.portfolio_media_objects o on o.bucket = 'portfolio-public' and o.path = m.public_path
             where encode(sha256(o.body), 'hex') = asset.hash
           ), '{}'::jsonb) as bundled_urls
    from public.content_publications p
  `, [bundledImageManifest]);
  return resolveMedia(snapshot.publications, snapshot.media_ids, false, snapshot.bundled_urls);
}

export const readPublications=cache(async ():Promise<Publication[]>=>{
  if(!databaseConfigured())return initialPublications();
  try {
    const endpoint = new URL(process.env.DATABASE_URL!);
    return await unstable_cache(loadPublications, ["portfolio-public-neon-v3", endpoint.host, endpoint.pathname, bundledImageManifest], {
      revalidate: 60,
      tags: [PUBLIC_CONTENT_TAG],
    })();
  } catch {
    console.warn("Konten publik Neon gagal dimuat. Menampilkan konten bawaan.");
    return initialPublications();
  }
});
