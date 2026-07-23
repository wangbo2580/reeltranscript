import { getEnv } from "@/server/env";
import { json } from "@/server/http";
import { verifyWebhookSignature } from "@/server/creem";
import { processEvent, type CreemWebhookEvent } from "@/server/billing";

export const dynamic = "force-dynamic";

// Creem webhook. Order matters:
//   1. Verify the creem-signature over the RAW body BEFORE trusting anything.
//   2. Claim the event id — but the claim is NOT a hard lock. Only a 'processed'
//      row short-circuits; a 'processing' row (from a crashed earlier attempt)
//      is re-claimed. Handlers are idempotent, so re-processing is safe.
//   3. On any DB failure, mark 'failed' and return non-2xx so Creem retries
//      (30s / 1m / 5m / 1h). Never insert the id as done before the work runs —
//      that was the old PayPal bug that could permanently drop an entitlement.
export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const rawBody = await req.text();
  const signature = req.headers.get("creem-signature");

  const valid = await verifyWebhookSignature(env.CREEM_WEBHOOK_SECRET, rawBody, signature).catch(
    () => false,
  );
  if (!valid) return json({ error: "invalid signature" }, 400);

  let event: CreemWebhookEvent;
  try {
    event = JSON.parse(rawBody) as CreemWebhookEvent;
  } catch {
    return json({ error: "invalid json" }, 400);
  }
  const eventId = event.id;
  if (!eventId) return json({ ok: true }); // nothing to key on — ack and move on

  const existing = await env.DB.prepare(`SELECT status FROM webhook_events WHERE event_id = ?1`)
    .bind(eventId)
    .first<{ status: string | null }>();
  if (existing?.status === "processed") return json({ ok: true, duplicate: true });

  await env.DB.prepare(
    `INSERT INTO webhook_events (event_id, event_type, status, attempts, received_at, updated_at)
     VALUES (?1, ?2, 'processing', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     ON CONFLICT(event_id) DO UPDATE SET
       attempts = attempts + 1, status = 'processing', updated_at = CURRENT_TIMESTAMP`,
  )
    .bind(eventId, event.eventType ?? null)
    .run();

  try {
    await processEvent(env, event);
    await env.DB.prepare(
      `UPDATE webhook_events SET status = 'processed', processed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE event_id = ?1`,
    )
      .bind(eventId)
      .run();
    return json({ ok: true });
  } catch (err) {
    console.error("creem webhook processing error", eventId, err);
    await env.DB.prepare(
      `UPDATE webhook_events SET status = 'failed', last_error = ?2, updated_at = CURRENT_TIMESTAMP WHERE event_id = ?1`,
    )
      .bind(eventId, String(err).slice(0, 300))
      .run()
      .catch(() => {});
    // Non-2xx → Creem retries with backoff.
    return json({ error: "processing failed" }, 500);
  }
}
