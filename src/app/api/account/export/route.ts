import { currentUser } from "@/server/auth";
import { getBillingSummary } from "@/server/billing";
import { getEnv } from "@/server/env";
import { errorJson } from "@/server/http";

export const dynamic = "force-dynamic";

type ExportedTranscript = {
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

function parseJson(value: string | null): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to export your data.", 401);

  const [billing, usage, library] = await Promise.all([
    getBillingSummary(env, user.id),
    env.DB.prepare(
      `SELECT month, count, duration_seconds
         FROM user_usage WHERE user_id = ?1 ORDER BY month DESC`,
    )
      .bind(user.id)
      .all<{ month: string; count: number; duration_seconds: number }>(),
    env.DB.prepare(
      `SELECT source_url, platform, title, transcript, language, timestamps_json,
              analysis_json, tags_json, created_at, updated_at
         FROM saved_transcripts WHERE user_id = ?1 ORDER BY created_at DESC`,
    )
      .bind(user.id)
      .all<ExportedTranscript>(),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      email: user.email,
      name: user.name,
      plan: user.plan,
      planKind: user.plan_kind,
      planExpiresAt: user.plan_expires_at,
    },
    billing: {
      plan: billing.plan,
      status: billing.status,
      currentPeriodEnd: billing.currentPeriodEnd,
      cancelAtPeriodEnd: billing.cancelAtPeriodEnd,
    },
    usage: usage.results,
    library: library.results.map((item) => ({
      sourceUrl: item.source_url,
      platform: item.platform,
      title: item.title,
      transcript: item.transcript,
      language: item.language,
      timestamps: parseJson(item.timestamps_json),
      analysis: parseJson(item.analysis_json),
      tags: parseJson(item.tags_json),
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    })),
  };

  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="reeltranscript-data-${date}.json"`,
      "cache-control": "private, no-store",
    },
  });
}
