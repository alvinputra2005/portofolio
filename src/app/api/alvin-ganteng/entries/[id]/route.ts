import {z} from "zod";
import {requireAdmin} from "@/lib/admin/server";
import {endpoint, result, readJson} from "@/lib/cms/http";
import {changeEntry, deleteEntry} from "@/lib/cms/store";
import {invalidatePublicContent} from "@/lib/cms/public-cache";

type Context = {params: Promise<{id: string}>};

export async function PATCH(request: Request, {params}: Context) {
  return endpoint(request, async () => {
    await requireAdmin();
    const {id} = await params;
    const {expected, draft} = z.object({draft: z.unknown(), expected: z.string().min(1)}).parse(await readJson(request));
    return result({entry: await changeEntry(id, expected, "save", draft)});
  });
}

export async function POST(request: Request, {params}: Context) {
  return endpoint(request, async () => {
    await requireAdmin();
    const {id} = await params;
    const body = z.object({action: z.enum(["publish", "unpublish"]), expected: z.string().min(1), draft: z.unknown().optional()})
      .parse(await readJson(request));
    const entry = await changeEntry(id, body.expected, body.action, body.draft);
    invalidatePublicContent();
    return result({ok: true, entry});
  });
}

export async function DELETE(request: Request, {params}: Context) {
  return endpoint(request, async () => {
    await requireAdmin();
    await deleteEntry((await params).id);
    invalidatePublicContent();
    return result({ok: true});
  });
}
