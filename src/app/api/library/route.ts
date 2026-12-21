import { currentUser, isPro } from "@/server/auth";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import type { ScriptAnalysis } from "@/lib/script-analysis";
import { canAccessCreditJob } from "@/server/credits";
import { checkedTrack, matchesTrack } from "@/server/timing";
import type { Segment } from "@/server/srt";
import type { TranslationLanguage } from "@/lib/translation";

export const dynamic = "force-dynamic";

type LibraryRow = {
  id: string;
  source_url: string;
  platform: string;
  title: string | null;
  original_transcript: string | null;
  original_timestamps_json: string | null;
  credit_job_id: string | null;
  transcript: string;
  language: string | null;
  timestamps_json: string | null;
  analysis_json: string | null;
  tags_json: string | null;
  created_at: string;
  updated_at: string;
};

type DraftRow = {
  saved_transcript_id: string;
  target_language: TranslationLanguage;
  updated_at: string;
};

function parseJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function serializeRow(row: LibraryRow) {
  return {
    id: row.id,
    sourceUrl: row.source_url,
    platform: row.platform,
    title: row.title,
    transcript: row.transcript,
    originalTranscript: row.original_transcript ?? row.transcript,
    originalTimestamps: parseJson<Segment[]>(row.original_timestamps_json ?? row.timestamps_json, []),
    creditJobId: row.credit_job_id,
    language: row.language,
    timestamps: parseJson<Segment[]>(row.timestamps_json, []),
    analysis: parseJson<ScriptAnalysis | null>(row.analysis_json, null),
    tags: parseJson<string[]>(row.tags_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to view your library.", 401);

  const query = new URL(req.url).searchParams.get("q")?.trim().slice(0, 120) ?? "";
  const requestedPage = Number.parseInt(new URL(req.url).searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(requestedPage) ? Math.max(1, Math.min(requestedPage, 10_000)) : 1;
  const pageSize = 25;
  const offset = (page - 1) * pageSize;
  const statement = query
    ? env.DB.prepare(
        `SELECT * FROM saved_transcripts
          WHERE user_id = ?1
            AND (transcript LIKE ?2 OR title LIKE ?2 OR source_url LIKE ?2 OR tags_json LIKE ?2)
          ORDER BY created_at DESC
          LIMIT ?3 OFFSET ?4`,
      ).bind(user.id, `%${query}%`, pageSize, offset)
    : env.DB.prepare(
        `SELECT * FROM saved_transcripts
          WHERE user_id = ?1
          ORDER BY created_at DESC
          LIMIT ?2 OFFSET ?3`,
      ).bind(user.id, pageSize, offset);

  const countStatement = query
    ? env.DB.prepare(
        `SELECT COUNT(*) AS total FROM saved_transcripts
          WHERE user_id = ?1
            AND (transcript LIKE ?2 OR title LIKE ?2 OR source_url LIKE ?2 OR tags_json LIKE ?2)`,
      ).bind(user.id, `%${query}%`)
    : env.DB.prepare(`SELECT COUNT(*) AS total FROM saved_transcripts WHERE user_id = ?1`).bind(
        user.id,
      );

  const [result, count] = await Promise.all([
    statement.all<LibraryRow>(),
    countStatement.first<{ total: number }>(),
  ]);
  const draftsByItem = new Map<string, Array<{
    targetLanguage: TranslationLanguage;
    updatedAt: string;
  }>>();
  if (result.results.length > 0) {
    const ids = result.results.map((row) => row.id);
    const placeholders = ids.map((_, index) => `?${index + 1}`).join(", ");
    const drafts = await env.DB.prepare(
      `SELECT saved_transcript_id, target_language, updated_at
         FROM saved_translation_drafts
        WHERE saved_transcript_id IN (${placeholders})
        ORDER BY updated_at DESC`,
    ).bind(...ids).all<DraftRow>();
    for (const draft of drafts.results) {
      const list = draftsByItem.get(draft.saved_transcript_id) ?? [];
      list.push({
        targetLanguage: draft.target_language,
        updatedAt: draft.updated_at,
      });
      draftsByItem.set(draft.saved_transcript_id, list);
    }
  }
  const total = count?.total ?? 0;
  return json({
    items: result.results.map((row) => ({
      ...serializeRow(row),
      translationDrafts: draftsByItem.get(row.id) ?? [],
    })),
    query,
    page,
    pageSize,
    total,
    hasMore: offset + result.results.length < total,
  }, 200, { "cache-control": "private, no-store" });
}

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to save this transcript.", 401);

  const body = (await req.json().catch(() => null)) as {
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
  } | null;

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

export async function DELETE(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to manage your library.", 401);

  const result = await env.DB.prepare(`DELETE FROM saved_transcripts WHERE user_id = ?1`)
    .bind(user.id)
    .run();
  return json({ deleted: result.meta.changes });
}
