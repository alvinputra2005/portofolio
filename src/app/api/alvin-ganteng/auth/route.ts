import {z} from "zod";
import {signIn, signOut} from "@/lib/admin/server";
import {endpoint, readJson, result} from "@/lib/cms/http";

export async function POST(request: Request) {
  return endpoint(request, async () => {
    const body = z.object({email: z.email(), password: z.string().min(1).max(512)}).parse(await readJson(request));
    await signIn(body.email, body.password);
    return result({ok: true});
  });
}

export async function DELETE(request: Request) {
  return endpoint(request, async () => {
    await signOut();
    return result({ok: true});
  });
}
