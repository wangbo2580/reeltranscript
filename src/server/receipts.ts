import type { AppEnv } from "./env";
import { hmacHex, json } from "./http";

export function operationKey(env: AppEnv, userId: string | undefined, ip: string, id: string) {
  return hmacHex(env.RATE_LIMIT_SECRET, JSON.stringify(["transcription", userId ? "account" : "ip", userId ?? ip, id]));
}

export async function receiptStatus(env: AppEnv, key: string, conflict = false) {
  const row = await env.DB.prepare(
    "SELECT state, credit_job_id FROM transcription_receipts WHERE receipt = ?1"
  ).bind(key).first<{ state: string; credit_job_id: string | null }>();
  return json({ state: row?.state ?? "unknown", creditJobId: row?.credit_job_id ?? null,
    ...(conflict ? { error: "This request has already been submitted.", reason: "already_submitted" } : {}) },
    conflict ? 409 : row ? 200 : 404, { "cache-control": "private, no-store" });
}

export async function runOnce(env: AppEnv, key: string, work: () => Promise<Response>) {
  const claim = await env.DB.prepare(
    "INSERT INTO transcription_receipts (receipt,state) VALUES (?1,'processing') ON CONFLICT(receipt) DO NOTHING"
  ).bind(key).run();
  if (!claim.meta.changes) return receiptStatus(env, key, true);
  // On an interrupted or ambiguous write keep processing. Never debit on a replay.
  const response = await work();
  const job = response.ok ? (await response.clone().json() as {creditJobId?: string}).creditJobId : null;
  try {
    await env.DB.prepare(
      "UPDATE transcription_receipts SET state=?2, credit_job_id=?3 WHERE receipt=?1 AND state='processing'"
    ).bind(key, response.ok ? "completed" : "failed", job ?? null).run();
    await env.DB.prepare(
      "DELETE FROM transcription_receipts WHERE receipt IN (SELECT receipt FROM transcription_receipts WHERE created_at < datetime('now','-30 days') LIMIT 8)"
    ).run();
  } catch {
    console.warn("receipt_update_pending");
  }
  return response;
}
