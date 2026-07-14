import { currentUser, isPro } from "@/server/auth";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import type { ScriptAnalysis } from "@/lib/script-analysis";
import type { Segment } from "@/server/srt";

export const dynamic = "force-dynamic";

type LibraryRow = {
  id: string;
  source_url: string;
  platform: string;
  title: string | null;
  transcript: string;
  language: string | null;
  timestamps_json: string | null;
  analysis_json: string | null;
  tags_json: string | null;
  created_at: string;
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
  const statement = query
    ? env.DB.prepare(
        `SELECT * FROM saved_transcripts
          WHERE user_id = ?1
            AND (transcript LIKE ?2 OR title LIKE ?2 OR source_url LIKE ?2 OR tags_json LIKE ?2)
          ORDER BY created_at DESC
          LIMIT 50`,
      ).bind(user.id, `%${query}%`)
    : env.DB.prepare(
        `SELECT * FROM saved_transcripts
          WHERE user_id = ?1
          ORDER BY created_at DESC
          LIMIT 50`,
      ).bind(user.id);

  const result = await statement.all<LibraryRow>();
  return json({ items: result.results.map(serializeRow), query });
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

  if (!isPro(user)) {
    const count = await env.DB.prepare(
      `SELECT COUNT(*) AS total FROM saved_transcripts WHERE user_id = ?1`,
    )
      .bind(user.id)
      .first<{ total: number }>();
    if ((count?.total ?? 0) >= 20) {
      return errorJson("Free accounts can save up to 20 transcripts. Upgrade for unlimited library storage.", 403);
    }
  }

  const id = crypto.randomUUID();
  const tags = (body?.tags ?? [])
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);

  await env.DB.prepare(
    `INSERT INTO saved_transcripts
      (id, user_id, source_url, platform, title, transcript, language,
       timestamps_json, analysis_json, tags_json)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`,
  )
    .bind(
      id,
      user.id,
      sourceUrl,
      body?.platform?.slice(0, 24) || "other",
      body?.title?.trim().slice(0, 160) || null,
      transcript,
      body?.language?.slice(0, 40) || null,
      JSON.stringify((body?.timestamps ?? []).slice(0, 2_000)),
      body?.analysis ? JSON.stringify(body.analysis) : null,
      JSON.stringify(tags),
    )
    .run();

  return json({ id, saved: true }, 201);
}
