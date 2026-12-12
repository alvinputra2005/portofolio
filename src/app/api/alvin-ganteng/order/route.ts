import {z} from "zod";
import {requireAdmin} from "@/lib/admin/server";
import {endpoint, readJson, result} from "@/lib/cms/http";
import {kinds} from "@/lib/cms/model";
import {reorderEntries} from "@/lib/cms/store";
import {invalidatePublicContent} from "@/lib/cms/public-cache";

export async function POST(request: Request) {
  return endpoint(request, async () => {
    await requireAdmin();
    const {kind, ids, publish} = z.object({kind: z.enum(kinds), ids: z.array(z.string()).max(1000), publish: z.boolean().default(false)})
      .parse(await readJson(request));
    const entries = await reorderEntries(kind, ids, publish);
    if (publish) invalidatePublicContent();
    return result({ok: true, entries});
  });
}
