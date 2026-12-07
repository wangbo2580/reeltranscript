import { currentUser } from "@/server/auth";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const validId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

// Share tokens are 128-bit random hex ids minted here. They never contain the
// library item id, so a share URL cannot be enumerated or correlated.
const TOKEN_RE = /^[0-9a-f]{32}$/;

function newToken(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

function shareUrl(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, "")}/share/${token}`;
}

export async function POST(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to share this transcript.", 401);
  const { id } = await params;
  if (!validId(id)) return errorJson("Invalid library item.", 400);

  // Ownership first: never create or reveal share state for another user's item.
  const item = await env.DB.prepare(
    `SELECT id FROM saved_transcripts WHERE id = ?1 AND user_id = ?2`,
  )
    .bind(id, user.id)
    .first<{ id: string }>();
  if (!item) return errorJson("Library item not found.", 404);

  // One share per transcript. Re-sharing returns the existing link instead of
  // rotating the token, so already-copied URLs keep working until revoked.
  await env.DB.prepare(
    `INSERT INTO saved_transcript_shares (token, saved_transcript_id, owner_user_id)
     VALUES (?1, ?2, ?3)
     ON CONFLICT (saved_transcript_id) DO NOTHING`,
  )
    .bind(newToken(), id, user.id)
    .run();

  const share = await env.DB.prepare(
    `SELECT token FROM saved_transcript_shares WHERE saved_transcript_id = ?1`,
  )
    .bind(id)
    .first<{ token: string }>();

  if (!share || !TOKEN_RE.test(share.token)) {
    return errorJson("Could not create a share link.", 500);
  }
  return json(
    { enabled: true, shareUrl: shareUrl(env.APP_ORIGIN, share.token) },
    200,
    { "cache-control": "private, no-store" },
  );
}

export async function GET(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to view share settings.", 401);
  const { id } = await params;
  if (!validId(id)) return errorJson("Invalid library item.", 400);

  const item = await env.DB.prepare(
    `SELECT id FROM saved_transcripts WHERE id = ?1 AND user_id = ?2`,
  )
    .bind(id, user.id)
    .first<{ id: string }>();
  if (!item) return errorJson("Library item not found.", 404);

  const share = await env.DB.prepare(
    `SELECT token FROM saved_transcript_shares WHERE saved_transcript_id = ?1`,
  )
    .bind(id)
    .first<{ token: string }>();

  return json(
    {
      enabled: Boolean(share),
      shareUrl: share && TOKEN_RE.test(share.token) ? shareUrl(env.APP_ORIGIN, share.token) : null,
    },
    200,
    { "cache-control": "private, no-store" },
  );
}

export async function DELETE(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to manage sharing.", 401);
  const { id } = await params;
  if (!validId(id)) return errorJson("Invalid library item.", 400);

  // Deleting the row revokes the token immediately. The owner_user_id guard
  // turns a cross-account revoke into a no-op instead of someone else's delete.
  await env.DB.prepare(
    `DELETE FROM saved_transcript_shares
      WHERE saved_transcript_id = ?1 AND owner_user_id = ?2`,
  )
    .bind(id, user.id)
    .run();

  // Idempotent: revoking an already-revoked share still reports "off".
  return json({ enabled: false }, 200, { "cache-control": "private, no-store" });
}
