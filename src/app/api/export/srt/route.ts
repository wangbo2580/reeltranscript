import { getEnv } from "@/server/env";
import { errorJson } from "@/server/http";
import { currentUser, isPro } from "@/server/auth";
import { segmentsToSrt, type Segment } from "@/server/srt";

export const dynamic = "force-dynamic";

// Pro-only. We don't store transcripts, so the client posts back the timestamps
// it already received from /api/transcribe, and we render a .srt file.
export async function POST(req: Request): Promise<Response> {
  const env = getEnv();

  const user = await currentUser(req, env);
  if (!user || !isPro(user)) {
    return errorJson("SRT export is a Pro feature. Sign in and upgrade to unlock it.", 402);
  }

  const body = (await req.json().catch(() => null)) as {
    timestamps?: Segment[];
    filename?: string;
  } | null;
  const segments = body?.timestamps;
  if (!Array.isArray(segments) || segments.length === 0) {
    return errorJson("No timestamps to export.", 400);
  }

  const srt = segmentsToSrt(segments);
  const filename = (body?.filename || "transcript").replace(/[^a-z0-9_-]/gi, "_");
  return new Response(srt, {
    status: 200,
    headers: {
      "content-type": "application/x-subrip; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}.srt"`,
    },
  });
}
