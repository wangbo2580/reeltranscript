import type { AppEnv } from "./env";
import { intVar } from "./env";
import { hmacSha256Hex } from "./http";

export async function uploadOwnerHash(
  env: AppEnv,
  input: { userId?: string | null; ip: string },
): Promise<string> {
  const owner = input.userId ? `user:${input.userId}` : `ip:${input.ip}`;
  return hmacSha256Hex(env.RATE_LIMIT_SECRET, `upload-owner:${owner}`);
}

export async function trackUpload(
  env: AppEnv,
  input: { key: string; ownerHash: string; size: number },
): Promise<void> {
  const ttlMinutes = intVar(env.UPLOAD_TTL_MINUTES, 30);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60_000).toISOString();
  await env.DB.prepare(
    `INSERT INTO upload_objects (object_key, owner_hash, size_bytes, expires_at)
     VALUES (?1, ?2, ?3, ?4)`,
  )
    .bind(input.key, input.ownerHash, input.size, expiresAt)
    .run();
}

export async function removeUpload(env: AppEnv, key: string): Promise<void> {
  try {
    await env.UPLOADS.delete(key);
  } catch {
    // Stop serving the object but keep the row for the next bounded cleanup pass.
    // Moving it behind older expired rows also prevents a stuck object starving them.
    await env.DB.prepare(
      "UPDATE upload_objects SET expires_at = CURRENT_TIMESTAMP WHERE object_key = ?1",
    ).bind(key).run();
    console.warn("Temporary upload deletion deferred");
    return;
  }
  await env.DB.prepare(`DELETE FROM upload_objects WHERE object_key = ?1`).bind(key).run();
}

export async function isLiveUpload(env: AppEnv, key: string): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT 1 FROM upload_objects
      WHERE object_key = ?1 AND datetime(expires_at) > CURRENT_TIMESTAMP`,
  )
    .bind(key)
    .first();
  return Boolean(row);
}

export async function isOwnedLiveUpload(
  env: AppEnv,
  key: string,
  ownerHash: string,
): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT 1 FROM upload_objects
      WHERE object_key = ?1 AND owner_hash = ?2
        AND datetime(expires_at) > CURRENT_TIMESTAMP`,
  )
    .bind(key, ownerHash)
    .first();
  return Boolean(row);
}

/** Bounded cleanup keeps abandoned objects from accumulating without a queue. */
export async function cleanupExpiredUploads(env: AppEnv, limit = 20): Promise<void> {
  const rows = await env.DB.prepare(
    `SELECT object_key FROM upload_objects
      WHERE datetime(expires_at) <= CURRENT_TIMESTAMP
      ORDER BY expires_at ASC LIMIT ?1`,
  )
    .bind(limit)
    .all<{ object_key: string }>();
  for (const row of rows.results) await removeUpload(env, row.object_key);
}
