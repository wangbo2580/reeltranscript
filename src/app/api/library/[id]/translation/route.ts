import { currentUser } from "@/server/auth";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { parseSavedTranslationDraft } from "@/lib/saved-translation";
import { isTranslationLanguage } from "@/lib/translation";
import type { TranslatedSegment, TranslationLanguage } from "@/lib/translation";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function GET(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to view bilingual drafts.", 401);
  const { id } = await params;
  if (!validId(id)) return errorJson("Invalid library item.", 400);

  const owner = await env.DB.prepare(
    `SELECT id FROM saved_transcripts WHERE id = ?1 AND user_id = ?2`,
  ).bind(id, user.id).first<{ id: string }>();
  if (!owner) return errorJson("Library item not found.", 404);

  const rows = await env.DB.prepare(
    `SELECT target_language, segments_json, updated_at
       FROM saved_translation_drafts WHERE saved_transcript_id = ?1
      ORDER BY updated_at DESC`,
  ).bind(id).all<{
    target_language: TranslationLanguage;
    segments_json: string;
    updated_at: string;
  }>();
  const drafts = rows.results.map((row) => {
    let segments: TranslatedSegment[] = [];
    try { segments = JSON.parse(row.segments_json) as TranslatedSegment[]; } catch { /* Ignore corrupt draft data. */ }
    return { targetLanguage: row.target_language, segments, updatedAt: row.updated_at };
  });
  return json({ drafts }, 200, { "cache-control": "private, no-store" });
}

export async function PUT(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to save bilingual drafts.", 401);
  const { id } = await params;
  if (!validId(id)) return errorJson("Invalid library item.", 400);

  // Bound request size before parsing user-authored text into memory or D1.
  if (Number(req.headers.get("content-length")) > 250_000) {
    return errorJson("Bilingual draft is too large.", 413);
  }
  const raw = await req.text();
  if (raw.length > 250_000) return errorJson("Bilingual draft is too large.", 413);
  const body = (() => { try { return JSON.parse(raw) as unknown; } catch { return null; } })();
  const draft = parseSavedTranslationDraft(body);
  if (!draft) return errorJson("Invalid bilingual draft or unsupported language.", 400);

  const result = await env.DB.prepare(
    `INSERT INTO saved_translation_drafts
       (saved_transcript_id, target_language, segments_json)
     SELECT ?1, ?2, ?3
      WHERE EXISTS (SELECT 1 FROM saved_transcripts WHERE id = ?1 AND user_id = ?4)
     ON CONFLICT(saved_transcript_id, target_language)
     DO UPDATE SET segments_json = excluded.segments_json, updated_at = CURRENT_TIMESTAMP`,
  ).bind(id, draft.targetLanguage, JSON.stringify(draft.segments), user.id).run();

  if (result.meta.changes === 0) return errorJson("Library item not found.", 404);
  return json({ saved: true, targetLanguage: draft.targetLanguage });
}

export async function DELETE(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to manage bilingual drafts.", 401);
  const { id } = await params;
  const targetLanguage = new URL(req.url).searchParams.get("targetLanguage");
  if (!validId(id) || !isTranslationLanguage(targetLanguage)) {
    return errorJson("Invalid library item or language.", 400);
  }
  const result = await env.DB.prepare(
    `DELETE FROM saved_translation_drafts
      WHERE saved_transcript_id = ?1 AND target_language = ?2
        AND EXISTS (SELECT 1 FROM saved_transcripts WHERE id = ?1 AND user_id = ?3)`,
  ).bind(id, targetLanguage, user.id).run();
  if (result.meta.changes === 0) return errorJson("Bilingual draft not found.", 404);
  return json({ deleted: true });
}
