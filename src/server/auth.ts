import type { AppEnv } from "./env";
import { getCookie, serializeCookie } from "./cookies";
import { clientIp, hmacSha256Hex } from "./http";
import { signSession, verifySession } from "./session";

export const SESSION_COOKIE = "rt_session";
export const STATE_COOKIE = "rt_oauth_state";
export const RETURN_TO_COOKIE = "rt_auth_return";
export const AUTH_EVENT_COOKIE = "rt_auth_event";
const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days
const PRELAUNCH_GOOGLE_SUB_PREFIX = "prelaunch:";
const PRELAUNCH_PLAN_EXPIRES_AT = "2099-12-31T23:59:59.999Z";

export type UserRow = {
  id: string;
  google_sub: string;
  email: string | null;
  name: string | null;
  plan: string; // 'free' | 'pro'
  plan_kind: string | null; // 'monthly' | 'annual'
  plan_expires_at: string | null;
};

export function isPro(u: UserRow): boolean {
  if (u.plan !== "pro") return false;
  if (!u.plan_expires_at) return false;
  return new Date(u.plan_expires_at).getTime() > Date.now();
}

export function isPrelaunchUser(user: UserRow): boolean {
  return user.google_sub.startsWith(PRELAUNCH_GOOGLE_SUB_PREFIX);
}

/**
 * Temporary anonymous-Pro mode for the exact Workers.dev prelaunch origin.
 * Matching both request host and APP_ORIGIN prevents this flag from carrying
 * over when a custom production domain is attached later.
 */
export function isPrelaunchOpenAccess(req: Request, env: AppEnv): boolean {
  if (env.PRELAUNCH_OPEN_ACCESS !== "true") return false;
  try {
    const requestHost = new URL(req.url).hostname.toLowerCase();
    const originHost = new URL(env.APP_ORIGIN).hostname.toLowerCase();
    return (
      originHost.endsWith(".workers.dev") &&
      requestHost === originHost
    );
  } catch {
    return false;
  }
}

export async function loadUser(env: AppEnv, id: string): Promise<UserRow | null> {
  return env.DB.prepare(`SELECT * FROM users WHERE id = ?1`).bind(id).first<UserRow>();
}

async function loadOrCreatePrelaunchUser(req: Request, env: AppEnv): Promise<UserRow> {
  const digest = await hmacSha256Hex(
    env.RATE_LIMIT_SECRET,
    `prelaunch-user:${clientIp(req)}`,
  );
  const id = `prelaunch_${digest.slice(0, 32)}`;
  const googleSub = `${PRELAUNCH_GOOGLE_SUB_PREFIX}${digest}`;

  await env.DB.prepare(
    `INSERT INTO users
       (id, google_sub, email, name, plan, plan_kind, plan_expires_at)
     VALUES (?1, ?2, NULL, 'Prelaunch Pro Tester', 'pro', NULL, ?3)
     ON CONFLICT(google_sub) DO UPDATE SET
       name = 'Prelaunch Pro Tester',
       plan = 'pro',
       plan_kind = NULL,
       plan_expires_at = excluded.plan_expires_at`,
  )
    .bind(id, googleSub, PRELAUNCH_PLAN_EXPIRES_AT)
    .run();

  const user = await env.DB.prepare(`SELECT * FROM users WHERE google_sub = ?1`)
    .bind(googleSub)
    .first<UserRow>();
  if (!user) throw new Error("Could not provision the prelaunch test user");
  return user;
}

/**
 * Resolve the signed-in user, or provision an IP-pseudonymous Pro test user on
 * the exact Workers.dev prelaunch origin while PRELAUNCH_OPEN_ACCESS is true.
 */
export async function currentUser(req: Request, env: AppEnv): Promise<UserRow | null> {
  const prelaunchOpen = isPrelaunchOpenAccess(req, env);
  const token = getCookie(req, SESSION_COOKIE);
  if (token) {
    const payload = await verifySession(token, env.SESSION_SECRET);
    if (payload) {
      const user = await loadUser(env, payload.uid);
      if (user && (!isPrelaunchUser(user) || prelaunchOpen)) return user;
    }
  }
  if (!prelaunchOpen) return null;
  return loadOrCreatePrelaunchUser(req, env);
}

/** Resolve only a real signed-in session. Never provisions the anonymous prelaunch user. */
export async function signedInUser(req: Request, env: AppEnv): Promise<UserRow | null> {
  const token = getCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const payload = await verifySession(token, env.SESSION_SECRET);
  if (!payload) return null;
  const user = await loadUser(env, payload.uid);
  return user && !isPrelaunchUser(user) ? user : null;
}

export async function upsertUser(
  env: AppEnv,
  g: { google_sub: string; email: string | null; name: string | null },
): Promise<{ user: UserRow; created: boolean }> {
  const existing = await env.DB.prepare(`SELECT * FROM users WHERE google_sub = ?1`)
    .bind(g.google_sub)
    .first<UserRow>();
  if (existing) {
    await env.DB.prepare(`UPDATE users SET email = ?2, name = ?3 WHERE id = ?1`)
      .bind(existing.id, g.email, g.name)
      .run();
    return { user: { ...existing, email: g.email, name: g.name }, created: false };
  }
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO users (id, google_sub, email, name) VALUES (?1, ?2, ?3, ?4)`,
  )
    .bind(id, g.google_sub, g.email, g.name)
    .run();
  return {
    user: {
      id,
      google_sub: g.google_sub,
      email: g.email,
      name: g.name,
      plan: "free",
      plan_kind: null,
      plan_expires_at: null,
    },
    created: true,
  };
}

export async function buildSessionCookie(env: AppEnv, user: UserRow): Promise<string> {
  // Fail loud — an empty secret would make sessions forgeable.
  if (!env.SESSION_SECRET) throw new Error("SESSION_SECRET is not configured");
  const token = await signSession(
    {
      uid: user.id,
      email: user.email,
      plan: user.plan,
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL,
    },
    env.SESSION_SECRET,
  );
  return serializeCookie(SESSION_COOKIE, token, {
    maxAge: SESSION_TTL,
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
  });
}

export function clearSessionCookie(): string {
  return serializeCookie(SESSION_COOKIE, "", {
    maxAge: 0,
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
  });
}
