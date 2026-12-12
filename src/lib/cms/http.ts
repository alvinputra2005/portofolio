import { NextResponse } from "next/server";
import { ApiError } from "@/lib/neon/server";
import { ZodError } from "zod";

export function result(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
export async function endpoint(request: Request, action: () => Promise<Response>) {
  try {
    if (!["GET", "HEAD"].includes(request.method)) {
      const origin = request.headers.get("origin");
      // Next may construct Request.url with an internal localhost hostname.
      // Browsers control Origin and Host, so compare against the actual incoming host.
      let valid=false;
      try { const source=new URL(origin||"");valid=["http:","https:"].includes(source.protocol)&&source.host===(request.headers.get("host")||new URL(request.url).host); } catch { /* Missing/opaque Origin is denied. */ }
      if (!valid) throw new ApiError("Request origin is not allowed.", 403);
    }
    return await action();
  } catch (error) {
    if (error instanceof ZodError) return result({ error: "Check the highlighted fields.", details: error.issues.map(i => `${i.path.join(".")}: ${i.message}`) }, 400);
    if (error instanceof ApiError) return result({ error: error.message }, error.status);
    // Never echo database messages, keys, provider errors or uploaded content.
    return result({ error: "Request failed. Check the connection and try again." }, 500);
  }
}
export async function readJson(request: Request) {
  const text = await request.text();
  if (text.length > 400000) throw new ApiError("Request data is too large.", 413);
  try { return JSON.parse(text); } catch { throw new ApiError("Invalid request format."); }
}
