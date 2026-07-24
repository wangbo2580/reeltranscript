import { getEnv } from "@/server/env";
import { serializeCookie } from "@/server/cookies";
import { RETURN_TO_COOKIE, STATE_COOKIE } from "@/server/auth";
import { safeReturnTo } from "@/server/safe-return-to";

export const dynamic = "force-dynamic";

// Start Google OAuth: set an anti-CSRF state cookie, redirect to consent.
export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const state = crypto.randomUUID();
  const returnTo = safeReturnTo(new URL(req.url).searchParams.get("returnTo"), env.APP_ORIGIN);
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });
  const headers = new Headers({
    location: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  });
  headers.append(
    "set-cookie",
    serializeCookie(STATE_COOKIE, state, {
        maxAge: 600,
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
        path: "/",
    }),
  );
  headers.append(
    "set-cookie",
    serializeCookie(RETURN_TO_COOKIE, returnTo, {
      maxAge: 600,
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
      path: "/",
    }),
  );
  return new Response(null, { status: 302, headers });
}
