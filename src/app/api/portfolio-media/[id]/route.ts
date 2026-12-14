import sharp from "sharp";
import {z} from "zod";
import {mediaResponse, readMediaFile} from "@/lib/cms/media";

const imageWidths = new Set(["128", "384", "704", "960"]);
const rasterTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
// Coalesce concurrent requests and keep only small, successful public variants.
const variants = new Map<string, { expires: number; result: Promise<{ body: Buffer; mime: string } | null> }>();

async function publicVariant(id: string, width: string | null) {
  const key = `${id}:${width ?? "original"}`;
  const cached = variants.get(key);
  if (cached && cached.expires > Date.now()) return cached.result;
  const result = (async () => {
    const media = await readMediaFile(id, true);
    if (!media) return null;
    if (width && rasterTypes.has(media.mime)) {
      const resized = await sharp(media.body, {limitInputPixels: 60_000_000}).rotate()
        .resize({width: Number(width), withoutEnlargement: true})
        .webp({quality: 80}).toBuffer().catch(() => null);
      if (resized && resized.length < media.body.length) return {body: resized, mime: "image/webp"};
    }
    return media;
  })();
  if (variants.size >= 32) variants.delete(variants.keys().next().value!);
  const entry = {expires: Date.now() + 300_000, result};
  variants.set(key, entry);
  try {
    const media = await result;
    if (!media || media.body.length > 1_000_000) {
      if (variants.get(key) === entry) variants.delete(key);
    }
    return media;
  } catch (error) {
    if (variants.get(key) === entry) variants.delete(key);
    throw error;
  }
}

export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response(null, {status: 404});
  try {
    const requestedWidth = new URL(request.url).searchParams.get("width");
    const width = requestedWidth && imageWidths.has(requestedWidth) ? requestedWidth : null;
    const media = await publicVariant(id.data, width);
    if (!media) return new Response(null, {status: 404});

    return mediaResponse(media.body, media.mime, true);
  } catch {
    return new Response(null, {status: 503, headers: {"Cache-Control": "no-store"}});
  }
}
