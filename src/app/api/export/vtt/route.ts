import { currentUser, isPro } from "@/server/auth";
import { getEnv } from "@/server/env";
import { errorJson } from "@/server/http";
import { normalizeSegments, segmentsToVtt } from "@/server/srt";
import { canAccessCreditJob } from "@/server/credits";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const body = (await req.json().catch(() => null)) as {
    timestamps?: unknown;
    filename?: string;
    creditJobId?: string;
  } | null;
  const user = await currentUser(req, env);
  const creditAccess = Boolean(
    user && (await canAccessCreditJob(env, user.id, body?.creditJobId)),
  );
  if (!user || (!isPro(user) && !creditAccess)) {
    return errorJson("VTT export requires Pro or a credit-funded transcript.", 402);
  }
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
