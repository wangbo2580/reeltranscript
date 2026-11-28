import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
// Relative (not "@/...") imports keep this module loadable by the plain-Node
// test runner without path-alias resolution.
import { CANONICAL_HOST, needsCanonicalRedirect } from "./lib/canonical-host";
import { verifySession } from "./server/session";

/** Keep in sync with SESSION_COOKIE in src/server/auth.ts. */
const SESSION_COOKIE = "rt_session";

/** Admin surfaces gated in middleware; exact match plus sub-paths. */
const ADMIN_FEEDBACK_PATHS = ["/admin/feedback", "/api/admin/feedback"];

type AdminGateBindings = {
  SESSION_SECRET?: string;
  FEEDBACK_ADMIN_EMAILS?: string;
};

function isAdminFeedbackPath(pathname: string): boolean {
  return ADMIN_FEEDBACK_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function readSessionToken(request: Request): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return rest.join("=");
  }
  return null;
}

function adminEmailAllowlist(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

function notFoundResponse(isApi: boolean): Response {
  const body = isApi ? JSON.stringify({ error: "Not found." }) : "Not Found";
  return new Response(body, {
    status: 404,
    headers: {
      "cache-control": "private, no-store, max-age=0",
      "content-type": isApi ? "application/json" : "text/plain; charset=utf-8",
      "x-robots-tag": "noindex, nofollow, noarchive",
    },
  });
}

/**
 * Bindings for the admin gate. `getCloudflareContext()` is loaded dynamically
 * and only when process.env is incomplete, so this module stays importable in
 * plain Node (unit tests, `next dev`) while the deployed worker resolves the
 * real secret bindings.
 */
async function adminGateBindings(): Promise<AdminGateBindings> {
  if (process.env.SESSION_SECRET && process.env.FEEDBACK_ADMIN_EMAILS) {
    return {
      SESSION_SECRET: process.env.SESSION_SECRET,
      FEEDBACK_ADMIN_EMAILS: process.env.FEEDBACK_ADMIN_EMAILS,
    };
  }
  let env: AdminGateBindings | undefined;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    env = getCloudflareContext().env as unknown as AdminGateBindings;
  } catch {
    env = undefined;
  }
  return {
    SESSION_SECRET: env?.SESSION_SECRET ?? process.env.SESSION_SECRET,
    FEEDBACK_ADMIN_EMAILS:
      env?.FEEDBACK_ADMIN_EMAILS ?? process.env.FEEDBACK_ADMIN_EMAILS,
  };
}

/**
 * Gate for /admin/feedback and /api/admin/feedback: only a signed-in user
 * whose email is on the FEEDBACK_ADMIN_EMAILS allowlist may proceed. Every
 * other request gets an indistinguishable 404. The API route handler still
 * re-checks authorization with the same allowlist as defense in depth.
 */
async function adminFeedbackGate(
  request: Request,
  bindings: AdminGateBindings,
): Promise<Response | null> {
  const secret = bindings.SESSION_SECRET;
  const token = readSessionToken(request);
  const payload = token && secret ? await verifySession(token, secret) : null;
  const email = (payload?.email ?? "").trim().toLowerCase();
  const allowlist = adminEmailAllowlist(bindings.FEEDBACK_ADMIN_EMAILS);
  if (!secret || !email || !allowlist.includes(email)) {
    return notFoundResponse(new URL(request.url).pathname.startsWith("/api/"));
  }
  return null;
}

export async function middleware(request: NextRequest): Promise<Response> {
  const url = new URL(request.url);
  // `next dev` keeps today's open local preview workflow (e.g. the
  // FeedbackInbox `?preview=1` mode). Built output inlines NODE_ENV as
  // "production", so the gate always runs in preview and production deploys.
  const gateAdminFeedback =
    process.env.NODE_ENV !== "development" &&
    isAdminFeedbackPath(url.pathname);
  if (gateAdminFeedback) {
    const blocked = await adminFeedbackGate(request, await adminGateBindings());
    if (blocked) return blocked;
  }

  const requestHost = request.headers.get("host")?.split(":", 1)[0]?.toLowerCase();
  if (
    !needsCanonicalRedirect({
      host: requestHost,
      urlProtocol: url.protocol,
      forwardedProtocol: request.headers.get("x-forwarded-proto"),
      cloudflareVisitor: request.headers.get("cf-visitor"),
    })
  ) {
    return NextResponse.next();
  }

  const canonicalUrl = new URL(request.url);
  canonicalUrl.protocol = "https:";
  canonicalUrl.hostname = CANONICAL_HOST;
  canonicalUrl.port = "";
  return NextResponse.redirect(canonicalUrl, 308);
}

export const config = {
  matcher: "/:path*",
};
