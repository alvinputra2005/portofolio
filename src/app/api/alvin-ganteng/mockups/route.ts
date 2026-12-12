import {z} from "zod";
import {requireAdmin} from "@/lib/admin/server";
import {ApiError, database} from "@/lib/neon/server";
import {endpoint, readJson, result} from "@/lib/cms/http";
import {designSchema} from "@/lib/mockup/model";
import {getMedia} from "@/lib/cms/media";
import {mediaIds} from "@/lib/cms/model";
import {cmsWrite} from "@/lib/cms/store";

export async function GET(request: Request) {
  return endpoint(request, async () => {
    await requireAdmin();
    const project = new URL(request.url).searchParams.get("project");
    if (!project) throw new ApiError("Choose a project.");
    const {rows: designs} = await database().query(
      "select * from public.mockup_designs where project_id = $1 order by updated_at desc", [project]);
    return result({designs});
  });
}

export async function POST(request: Request) {
  return endpoint(request, async () => {
    await requireAdmin();
    const body = z.object({id: z.uuid().optional(), projectId: z.string(), design: designSchema, expected: z.string().optional()})
      .parse(await readJson(request));
    const design = await cmsWrite(async client => {
      const {rowCount} = await client.query("select 1 from public.content_entries where id = $1 and kind = 'project'", [body.projectId]);
      if (!rowCount) throw new ApiError("Project not found.", 404);
      const ids = mediaIds(body.design);
      if ((await getMedia(ids, client)).length !== ids.length) throw new ApiError("Some assets could not be accessed.");
      if (!body.id) {
        return (await client.query("insert into public.mockup_designs (project_id, design) values ($1, $2) returning *",
          [body.projectId, body.design])).rows[0];
      }
      const {rows: [current]} = await client.query<{updated_at: string}>(
        "select updated_at from public.mockup_designs where id = $1 and project_id = $2 for update", [body.id, body.projectId]);
      if (!current || current.updated_at !== body.expected) throw new ApiError("The design changed. Reload and try again.", 409);
      return (await client.query("update public.mockup_designs set design = $2, updated_at = clock_timestamp() where id = $1 returning *",
        [body.id, body.design])).rows[0];
    });
    return result({design});
  });
}

export async function DELETE(request: Request) {
  return endpoint(request, async () => {
    await requireAdmin();
    const {id} = z.object({id: z.uuid()}).parse(await readJson(request));
    await cmsWrite(client => client.query("delete from public.mockup_designs where id = $1", [id]));
    return result({ok: true});
  });
}
