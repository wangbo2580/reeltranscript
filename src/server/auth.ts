import type { AppEnv } from "./env";
import { getCookie, serializeCookie } from "./cookies";
import { signSession, verifySession } from "./session";

export const SESSION_COOKIE = "rt_session";
export const STATE_COOKIE = "rt_oauth_state";
export const RETURN_TO_COOKIE = "rt_auth_return";
const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days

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

export async function loadUser(env: AppEnv, id: string): Promise<UserRow | null> {
  return env.DB.prepare(`SELECT * FROM users WHERE id = ?1`).bind(id).first<UserRow>();
}

/** Resolve the logged-in user from the session cookie (fresh DB read for plan). */
export async function currentUser(req: Request, env: AppEnv): Promise<UserRow | null> {
  const token = getCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const payload = await verifySession(token, env.SESSION_SECRET);
  if (!payload) return null;
  return loadUser(env, payload.uid);
}

export async function upsertUser(
  env: AppEnv,
  g: { google_sub: string; email: string | null; name: string | null },
): Promise<UserRow> {
  const existing = await env.DB.prepare(`SELECT * FROM users WHERE google_sub = ?1`)
    .bind(g.google_sub)
    .first<UserRow>();
  if (existing) {
    await env.DB.prepare(`UPDATE users SET email = ?2, name = ?3 WHERE id = ?1`)
      .bind(existing.id, g.email, g.name)
      .run();
    return { ...existing, email: g.email, name: g.name };
  }
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO users (id, google_sub, email, name) VALUES (?1, ?2, ?3, ?4)`,
  )
    .bind(id, g.google_sub, g.email, g.name)
    .run();
  return {
    id,
    google_sub: g.google_sub,
    email: g.email,
    name: g.name,
    plan: "free",
    plan_kind: null,
    plan_expires_at: null,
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
