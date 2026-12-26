import type { AppEnv } from "./env";
import type { ResolvedMedia } from "./media";

// Short-lived opaque preview in memory, never a quota decision.
const enc = new TextEncoder();
const lifetime = 90_000;
async function ticketKey(env: AppEnv) {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode("reel-media-preview/v1:" + env.RATE_LIMIT_SECRET));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
function scope(user: string | undefined, ip: string, url: string) {
  return enc.encode(JSON.stringify([user ? "account" : "ip", user || ip, url]));
}

export async function issuePreview(env: AppEnv, user: string | undefined, ip: string, url: string, media: ResolvedMedia) {
  if (!env.RATE_LIMIT_SECRET || !media.durationSec || !media.mediaUrl.startsWith("https://") ||
      media.mediaUrl.length > 5000 || (!user && (!ip || ip === "0.0.0.0"))) return undefined;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: scope(user, ip, url) },
    await ticketKey(env), enc.encode(JSON.stringify({ media, expires: Date.now() + lifetime })),
  );
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(cipher)));
}

export async function readPreview(env: AppEnv, user: string | undefined, ip: string, url: string, ticket: unknown) {
  if (!env.RATE_LIMIT_SECRET || (!user && (!ip || ip === "0.0.0.0")) || typeof ticket !== "string" || ticket.length > 10000) return;
  try {
    const bytes = Uint8Array.from(atob(ticket), (c) => c.charCodeAt(0));
    const data = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: scope(user, ip, url) },
      await ticketKey(env), bytes.slice(12),
    );
    const { media, expires } = JSON.parse(new TextDecoder().decode(data)) as { media: ResolvedMedia; expires: number };
    if (expires > Date.now() && expires <= Date.now() + lifetime) return media;
  } catch { /* Resolve normally. */ }
}
