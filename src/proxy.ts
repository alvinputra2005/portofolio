import {NextResponse} from "next/server";

export function proxy() {
  return NextResponse.next({headers: {"Cache-Control": "private, no-store"}});
}

export const config = {matcher: ["/alvin-ganteng/:path*", "/api/alvin-ganteng/:path*"]};
