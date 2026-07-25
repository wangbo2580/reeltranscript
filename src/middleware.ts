import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const CANONICAL_HOST = "reeltranscript.com";
const REDIRECT_HOSTS = new Set([
  "www.reeltranscript.com",
  "reeltranscript.wbo861496.workers.dev",
]);

export function middleware(request: NextRequest): NextResponse {
  const requestHost = request.headers.get("host")?.split(":", 1)[0]?.toLowerCase();
  if (!requestHost || !REDIRECT_HOSTS.has(requestHost)) {
    return NextResponse.next();
  }

  const canonicalUrl = request.nextUrl.clone();
  canonicalUrl.protocol = "https:";
  canonicalUrl.hostname = CANONICAL_HOST;
  canonicalUrl.port = "";
  return NextResponse.redirect(canonicalUrl, 308);
}

export const config = {
  matcher: "/:path*",
};
