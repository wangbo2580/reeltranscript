import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { CANONICAL_HOST, needsCanonicalRedirect } from "./lib/canonical-host";
import { SESSION_COOKIE } from "./server/auth";
import { verifySession } from "./server/session";

/**
 * Admin gate for /admin/feedback and /api/admin/feedback.
 *
 * Passes through only requests whose session cookie verifies against
 * SESSION_SECRET, does not belong to the anonymous prelaunch user, and whose
 * email is on the FEEDBACK_ADMIN_EMAILS allowlist — mirroring authorize() in
 * src/app/api/admin/feedback/route.ts, which stays the authoritative
 * per-request check. Everything else is blocked with 404 (noindex) so the
 * admin paths stop being publicly reachable without revealing that they
 * exist. The public feedback submit endpoint /api/feedback is never gated.
 */
export type AdminFeedbackGateDecision = { action: "next" } | { action: "block" };

function isAdminFeedbackPath(pathname: string): boolean {
  return (
    pathname === "/admin/feedback" ||
    pathname.startsWith("/admin/feedback/") ||
    pathname === "/api/admin/feedback" ||
    pathname.startsWith("/api/admin/feedback/")
  );
}

export async function adminFeedbackGate(input: {
  pathname: string;
  sessionToken: string | null | undefined;
  sessionSecret: string | null | undefined;
  adminEmails: Iterable<string>;
}): Promise<AdminFeedbackGateDecision> {
  if (!isAdminFeedbackPath(input.pathname)) return { action: "next" };
  if (!input.sessionSecret) return { action: "block" };

  const payload = input.sessionToken
    ? await verifySession(input.sessionToken, input.sessionSecret)
    : null;
  if (!payload || payload.uid.startsWith("prelaunch_")) return { action: "block" };

  const email = payload.email?.trim().toLowerCase() ?? "";
  if (!email) return { action: "block" };
  const allowed = new Set(
    [...input.adminEmails].map((value) => value.trim().toLowerCase()).filter(Boolean),
  );
  if (!allowed.size || !allowed.has(email)) return { action: "block" };
  return { action: "next" };
}

function readEnvVar(key: string): string | undefined {
  try {
    const env = getCloudflareContext().env as unknown as
      | Record<string, string | undefined>
      | undefined;
    if (env?.[key]) return env[key];
  } catch {
    // getCloudflareContext is unavailable outside the OpenNext runtime;
    // fall back to process.env (populated by the Workers runtime and dev tooling).
  }
  return process.env[key];
}

function blockedResponse(): NextResponse {
  return NextResponse.json(
    { error: "Not found." },
    {
      status: 404,
      headers: {
        "cache-control": "no-store",
        "x-robots-tag": "noindex, nofollow",
      },
    },
  );
}

/**
 * The site's event endpoint is public at /api/_site/events, but the App
 * Router never registers underscore-prefixed folders, so the handler in
 * src/app/api/_site/events stays inert. The identical handlers are
 * re-exported (never duplicated) at src/app/api/site-events/route.ts, and
 * this rewrite maps the public URL onto that routable path, so POST and the
 * panel GET reach the same code with the method, body, headers, query, and
 * response untouched. Middleware does not run again on internal rewrites,
 * so there is no loop.
 */
function siteEventsRewrite(request: NextRequest): NextResponse | null {
  if (request.nextUrl.pathname !== "/api/_site/events") return null;
  const url = request.nextUrl.clone();
  url.pathname = "/api/site-events";
  return NextResponse.rewrite(url);
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const requestHost = request.headers.get("host")?.split(":", 1)[0]?.toLowerCase();
  if (
    needsCanonicalRedirect({
      host: requestHost,
      urlProtocol: request.nextUrl.protocol,
      forwardedProtocol: request.headers.get("x-forwarded-proto"),
      cloudflareVisitor: request.headers.get("cf-visitor"),
    })
  ) {
    const canonicalUrl = request.nextUrl.clone();
    canonicalUrl.protocol = "https:";
    canonicalUrl.hostname = CANONICAL_HOST;
    canonicalUrl.port = "";
    return NextResponse.redirect(canonicalUrl, 308);
  }

  const eventsRewrite = siteEventsRewrite(request);
  if (eventsRewrite) return eventsRewrite;

  const decision = await adminFeedbackGate({
    pathname: request.nextUrl.pathname,
    sessionToken: request.cookies.get(SESSION_COOKIE)?.value,
    sessionSecret: readEnvVar("SESSION_SECRET"),
    adminEmails: (readEnvVar("FEEDBACK_ADMIN_EMAILS") ?? "").split(","),
  });
  if (decision.action === "next") return NextResponse.next();
  return blockedResponse();
}

export const config = {
  matcher: "/:path*",
};
