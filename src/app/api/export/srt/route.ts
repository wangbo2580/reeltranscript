import { getEnv } from "@/server/env";
import { errorJson } from "@/server/http";
import { currentUser, isPro } from "@/server/auth";
import { normalizeSegments, segmentsToSrt } from "@/server/srt";

export const dynamic = "force-dynamic";

// Pro-only. Export uses the timestamps already returned to the client. Saving a
// transcript to the cloud Library remains a separate, explicit user action.
export async function POST(req: Request): Promise<Response> {
  const env = getEnv();

  const user = await currentUser(req, env);
  if (!user || !isPro(user)) {
    return errorJson("SRT export is a Pro feature. Sign in and upgrade to unlock it.", 402);
  }

  const body = (await req.json().catch(() => null)) as {
    timestamps?: unknown;
    filename?: string;
  } | null;
  const segments = normalizeSegments(body?.timestamps);
  if (segments.length === 0) {
    return errorJson("No timestamps to export.", 400);
  }

  const srt = segmentsToSrt(segments);
  const filename = (body?.filename || "transcript").replace(/[^a-z0-9_-]/gi, "_").slice(0, 80);
  return new Response(srt, {
    status: 200,
    headers: {
      "content-type": "application/x-subrip; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}.srt"`,
    },
  });
}
