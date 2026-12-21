import { currentUser } from "@/server/auth";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { checkedTrack, matchesTrack } from "@/server/timing";
import { analyzeTranscript } from "@/lib/script-analysis";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function validId(id: string): boolean {
  return /^[0-9a-f-]{36}$/i.test(id);
}

export async function PATCH(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to manage your library.", 401);

  const { id } = await params;
  if (!validId(id)) return errorJson("Invalid library item.", 400);

  const body = (await req.json().catch(() => null)) as {
    title?: string;
    tags?: string[];
    transcript?: string;
    timestamps?: unknown;
  } | null;
  if (!body) return errorJson("Invalid update.", 400);

  const title = body.title?.trim().slice(0, 160) || null;
  const tags = (body.tags ?? [])
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
  const hasTranscriptUpdate = typeof body.transcript === "string";
  const transcript = hasTranscriptUpdate ? body.transcript!.trim() : null;
  if (hasTranscriptUpdate && (!transcript || transcript.length > 100_000)) {
    return errorJson("Transcript must be between 1 and 100,000 characters.", 400);
  }
  const analysisJson = hasTranscriptUpdate
    ? JSON.stringify(analyzeTranscript(transcript!))
    : null;

  const track = checkedTrack(body.timestamps);
  const timed = !!transcript && !!track.length && matchesTrack(transcript, track);
  const result = await env.DB.prepare(
    `UPDATE saved_transcripts
       SET title = CASE WHEN ?8 THEN ?1 ELSE title END,
           original_transcript = COALESCE(original_transcript, transcript),
           original_timestamps_json = COALESCE(original_timestamps_json, timestamps_json, '[]'),
           tags_json = COALESCE(?2, tags_json),
           transcript = CASE WHEN ?3 IS NULL THEN transcript ELSE ?3 END,
           timestamps_json = CASE WHEN ?3 IS NULL THEN timestamps_json ELSE ?7 END,
           analysis_json = CASE WHEN ?3 IS NULL THEN analysis_json ELSE ?4 END,
           updated_at = datetime('now')
     WHERE id = ?5 AND user_id = ?6`,
  )
    .bind(title, body.tags === undefined ? null : JSON.stringify(tags), transcript, analysisJson,
      id, user.id, JSON.stringify(timed ? track : []), body.title === undefined ? 0 : 1)
    .run();

  if (result.meta.changes === 0) return errorJson("Library item not found.", 404);
  return json({ updated: true, title, tags, transcriptEdited: hasTranscriptUpdate, timingNeedsReview: hasTranscriptUpdate && !timed });
}

export async function DELETE(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to manage your library.", 401);

  const { id } = await params;
  if (!validId(id)) return errorJson("Invalid library item.", 400);

  const result = await env.DB.prepare(
    `DELETE FROM saved_transcripts WHERE id = ?1 AND user_id = ?2`,
  )
    .bind(id, user.id)
    .run();

  if (result.meta.changes === 0) return errorJson("Library item not found.", 404);
  return json({ deleted: true });
}
