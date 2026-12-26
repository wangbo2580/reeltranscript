import { isPro, type UserRow } from "./auth";
import type { AppEnv } from "./env";
import type { Segment } from "./srt";
import type { ScriptAnalysis } from "@/lib/script-analysis";
import { canAccessCreditJob } from "./credits";
import { checkedTrack, matchesTrack } from "./timing";
import { errorJson, json } from "./http";

export type LibraryInput = {
    sourceUrl?: string;
    platform?: string;
    title?: string;
    transcript?: string;
    originalTranscript?: string;
    originalTimestamps?: Segment[];
    creditJobId?: string;
    language?: string;
    timestamps?: Segment[];
    analysis?: ScriptAnalysis;
    tags?: string[];
};

export async function saveTranscript(env: AppEnv, user: UserRow, body: LibraryInput | null) {

  const sourceUrl = body?.sourceUrl?.trim().slice(0, 2048);
  const transcript = body?.transcript?.trim();
  if (!sourceUrl || !/^https?:\/\//i.test(sourceUrl)) return errorJson("Invalid source URL.", 400);
  if (!transcript || transcript.length > 100_000) {
    return errorJson("Transcript must be between 1 and 100,000 characters.", 400);
  }

  const job = typeof body?.creditJobId === "string" ? body.creditJobId : null;
  if (job && !await canAccessCreditJob(env, user.id, job)) return errorJson("Transcript not found.", 404);
  const track = checkedTrack(body?.timestamps);
  const original = typeof body?.originalTranscript === "string" && body.originalTranscript.trim() || transcript;
  if (original.length > 100_000) return errorJson("Original text too long.", 400);
  const originalTrack = checkedTrack(body?.originalTimestamps ?? body?.timestamps);

  const duplicate = await env.DB.prepare(
    `SELECT id FROM saved_transcripts
      WHERE user_id = ?1 AND source_url = ?2 AND transcript = ?3 AND credit_job_id IS ?4 AND COALESCE(original_transcript, transcript) = ?5 LIMIT 1`,
  )
    .bind(user.id, sourceUrl, transcript, job, original)
    .first<{ id: string }>();
  if (duplicate) return json({ id: duplicate.id, saved: true, duplicate: true });

  const id = crypto.randomUUID();
  const tags = (body?.tags ?? [])
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);

  const inserted = await env.DB.prepare(
    `INSERT INTO saved_transcripts
      (id, user_id, source_url, platform, title, transcript, language,
       timestamps_json, analysis_json, tags_json, credit_job_id, original_transcript, original_timestamps_json)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13
     WHERE ?14 = 1 OR (SELECT COUNT(*) FROM saved_transcripts WHERE user_id = ?2) < 20`,
  )
    .bind(
      id,
      user.id,
      sourceUrl,
      body?.platform?.slice(0, 24) || "other",
      body?.title?.trim().slice(0, 160) || null,
      transcript,
      body?.language?.slice(0, 40) || null,
      JSON.stringify(matchesTrack(transcript, track) ? track : []),
      body?.analysis ? JSON.stringify(body.analysis) : null,
      JSON.stringify(tags), job, original,
      JSON.stringify(matchesTrack(original, originalTrack) ? originalTrack : []), isPro(user) ? 1 : 0,
    )
    .run();

  if (!inserted.meta.changes) return errorJson("Free accounts can save up to 20 transcripts.", 403);
  return json({ id, saved: true }, 201);
}
