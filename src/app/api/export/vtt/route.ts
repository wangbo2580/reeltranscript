import { currentUser, isPro } from "@/server/auth";
import { getEnv } from "@/server/env";
import { errorJson } from "@/server/http";
import { normalizeSegments, segmentsToVtt } from "@/server/srt";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user || !isPro(user)) {
    return errorJson("VTT export is a Pro feature. Sign in and upgrade to unlock it.", 402);
  }

  const body = (await req.json().catch(() => null)) as {
    timestamps?: unknown;
    filename?: string;
  } | null;
  const segments = normalizeSegments(body?.timestamps);
  if (segments.length === 0) {
    return errorJson("No timestamps to export.", 400);
  }

  const vtt = segmentsToVtt(segments);
  const filename = (body?.filename || "transcript").replace(/[^a-z0-9_-]/gi, "_").slice(0, 80);
  return new Response(vtt, {
    status: 200,
    headers: {
      "content-type": "text/vtt; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}.vtt"`,
    },
  });
}
