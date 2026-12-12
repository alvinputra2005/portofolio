import sharp from "sharp";
import {z} from "zod";
import {mediaResponse, readMediaFile} from "@/lib/cms/media";

const imageWidths = new Set(["384", "704", "960"]);
const rasterTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response(null, {status: 404});
  try {
    const media = await readMediaFile(id.data, true);
    if (!media) return new Response(null, {status: 404});

    const width = new URL(request.url).searchParams.get("width");
    if (width && imageWidths.has(width) && rasterTypes.has(media.mime)) {
      // Older CMS uploads may be too large to decode or already smaller than the WebP variant.
      const resized = await sharp(media.body, {limitInputPixels: 60_000_000}).rotate()
        .resize({width: Number(width), withoutEnlargement: true})
        .webp({quality: 80}).toBuffer().catch(() => null);
      if (resized && resized.length < media.body.length) return mediaResponse(resized, "image/webp", true);
    }

    return mediaResponse(media.body, media.mime, true);
  } catch {
    return new Response(null, {status: 503, headers: {"Cache-Control": "no-store"}});
  }
}
