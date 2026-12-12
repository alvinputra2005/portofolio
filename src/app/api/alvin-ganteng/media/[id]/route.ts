import {z} from "zod";
import sharp from "sharp";
import {requireAdmin} from "@/lib/admin/server";
import {ApiError,databaseError,retryDatabaseConnection} from "@/lib/neon/server";
import {endpoint, result} from "@/lib/cms/http";
import {mediaIds} from "@/lib/cms/model";
import {getMedia, mediaResponse, readMediaFile} from "@/lib/cms/media";
import {cmsWrite} from "@/lib/cms/store";

type Context = {params: Promise<{id: string}>};

export async function GET(request: Request, {params}: Context) {
  return endpoint(request, async () => {
    await requireAdmin();
    const id = z.uuid().parse((await params).id);
    const file = await retryDatabaseConnection(() => readMediaFile(id)).catch(error => { throw databaseError(error); });
    if (!file) throw new ApiError("Media not found.", 404);
    if (new URL(request.url).searchParams.get("thumbnail") !== "1") return mediaResponse(file.body, file.mime);
    if (!file.mime.startsWith("image/")) throw new ApiError("Preview is available for images only.");
    const thumbnail = await sharp(file.body, {limitInputPixels: 60000000}).rotate()
      .resize({width: 256, height: 180, fit: "inside", withoutEnlargement: true}).webp({quality: 80}).toBuffer();
    return mediaResponse(thumbnail, "image/webp");
  });
}

export async function DELETE(request: Request, {params}: Context) {
  return endpoint(request, async () => {
    await requireAdmin();
    const id = z.uuid().parse((await params).id).toLowerCase();
    await cmsWrite(async client => {
      const [media] = await getMedia([id], client);
      if (!media) throw new ApiError("Media not found.", 404);
      const {rows} = await client.query(`
        select draft as payload from public.content_entries
        union all select payload from public.content_publications
        union all select design from public.mockup_designs
      `);
      if (mediaIds(rows.map(row => row.payload)).includes(id)) {
        throw new ApiError("This file is in use. Remove it from all content and mockups first.", 409);
      }
      await client.query(`delete from public.portfolio_media_objects where
        (bucket = 'portfolio-media' and path = $1) or (bucket = 'portfolio-public' and path = $2)`,
      [media.private_path, media.public_path]);
      await client.query("delete from public.portfolio_media where id = $1", [id]);
    });
    return result({ok: true});
  });
}
