import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { CANONICAL_HOST, needsCanonicalRedirect } from "@/lib/canonical-host";

export function middleware(request: NextRequest): NextResponse {
  const requestHost = request.headers.get("host")?.split(":", 1)[0]?.toLowerCase();
  if (
    !needsCanonicalRedirect({
      host: requestHost,
      urlProtocol: request.nextUrl.protocol,
      forwardedProtocol: request.headers.get("x-forwarded-proto"),
      cloudflareVisitor: request.headers.get("cf-visitor"),
    })
  ) {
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
