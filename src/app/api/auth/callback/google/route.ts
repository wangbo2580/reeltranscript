import { getEnv } from "@/server/env";
import { getCookie, serializeCookie } from "@/server/cookies";
import {
  AUTH_EVENT_COOKIE,
  RETURN_TO_COOKIE,
  STATE_COOKIE,
  upsertUser,
  buildSessionCookie,
} from "@/server/auth";
import { safeReturnTo } from "@/server/safe-return-to";

export const dynamic = "force-dynamic";

function back(env: ReturnType<typeof getEnv>, error?: string): Response {
  const url = `${env.APP_ORIGIN}/${error ? `?auth=${error}` : ""}`;
  const headers = new Headers({ location: url });
  for (const name of [STATE_COOKIE, RETURN_TO_COOKIE]) {
    headers.append(
      "set-cookie",
      serializeCookie(name, "", {
        maxAge: 0,
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
        path: "/",
      }),
    );
  }
  return new Response(null, {
    status: 302,
    headers,
  });
}

export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = getCookie(req, STATE_COOKIE);
  const returnTo = getCookie(req, RETURN_TO_COOKIE);

  // 1. Verify state (CSRF)
  if (!code || !state || !savedState || state !== savedState) {
    return back(env, "failed");
  }

  // 2. Exchange code for tokens
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_REDIRECT_URI,
      grant_type: "authorization_code",
    }).toString(),
  });
  const token = (await tokenRes.json().catch(() => null)) as { access_token?: string } | null;
  if (!tokenRes.ok || !token?.access_token) return back(env, "failed");

  // 3. Fetch the user profile
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${token.access_token}` },
  });
  const info = (await infoRes.json().catch(() => null)) as {
    sub?: string;
    email?: string;
    name?: string;
  } | null;
  if (!info?.sub) return back(env, "failed");

  // 4. Upsert user + issue session
  const { user, created } = await upsertUser(env, {
    google_sub: info.sub,
    email: info.email ?? null,
    name: info.name ?? null,
  });
  const sessionCookie = await buildSessionCookie(env, user);

  const headers = new Headers();
  headers.set("location", `${env.APP_ORIGIN}${safeReturnTo(returnTo, env.APP_ORIGIN)}`);
  headers.append("set-cookie", sessionCookie);
  headers.append(
    "set-cookie",
    serializeCookie(AUTH_EVENT_COOKIE, created ? "sign_up" : "login", {
      maxAge: 300,
      secure: true,
      sameSite: "Lax",
      path: "/",
    }),
  );
  headers.append(
    "set-cookie",
    serializeCookie(STATE_COOKIE, "", {
      maxAge: 0,
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
      path: "/",
    }),
  );
  headers.append(
    "set-cookie",
    serializeCookie(RETURN_TO_COOKIE, "", {
      maxAge: 0,
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
      path: "/",
    }),
  );
  return new Response(null, { status: 302, headers });
}
