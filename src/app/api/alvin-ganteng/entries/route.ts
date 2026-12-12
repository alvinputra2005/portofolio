import {z} from "zod";
import {requireAdmin} from "@/lib/admin/server";
import {endpoint, result, readJson} from "@/lib/cms/http";
import {kinds, payloadSchema} from "@/lib/cms/model";
import {readAdminEntries} from "@/lib/cms/admin-queries";
import {createEntry} from "@/lib/cms/store";

export async function GET(request: Request) {
  return endpoint(request, async () => {
    await requireAdmin();
    const filter = new URL(request.url).searchParams.get("kind");
    const kind = filter ? z.enum(kinds).parse(filter) : undefined;
    return result(await readAdminEntries(kind));
  });
}

export async function POST(request: Request) {
  return endpoint(request, async () => {
    await requireAdmin();
    const {kind, draft} = z.object({kind: z.enum(kinds), draft: z.unknown()}).parse(await readJson(request));
    const entry = await createEntry(kind, payloadSchema(kind).parse(draft));
    return result({entry}, 201);
  });
}
