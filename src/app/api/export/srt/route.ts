import { getEnv } from "@/server/env";
import { errorJson } from "@/server/http";
import { currentUser, isPro } from "@/server/auth";
import { checkedTrack } from "@/server/timing";
import { segmentsToSrt } from "@/server/srt";
import { canAccessCreditJob, hasActiveCreditPack } from "@/server/credits";

export const dynamic = "force-dynamic";

// Free and anonymous visitors get a structured 402 so the tool UI can show the
// upgrade prompt and link to /#pricing. Pro subscribers and credit-funded
// transcripts keep access; TXT copy/download remains free for everyone.
function upgradeRequired(feature: "srt_export" | "vtt_export", plan: "free" | "anonymous"): Response {
  const label = feature === "srt_export" ? "SRT" : "VTT";
  return Response.json(
    {
      error: `${label} export is locked on the free plan. Upgrade to Pro ($8/month or $59/year) or buy 200 minutes ($4.99) to unlock SRT/VTT export.`,
      code: "upgrade_required",
      feature,
      plan,
      upgradeUrl: "/#pricing",
      pricing: {
        creditPack: { title: "Buy 200 minutes", price: "$4.99" },
        pro: {
          title: "Get Pro",
          price: "$8/month",
          annual: { title: "Save with annual", price: "$59/year" },
        },
      },
    },
    { status: 402, headers: { "cache-control": "no-store" } },
  );
}

// Pro or credit-funded job. Export uses timestamps already returned to the client. Saving a
// transcript to the cloud Library remains a separate, explicit user action.
export async function POST(req: Request): Promise<Response> {
  const env = getEnv();

  const body = (await req.json().catch(() => null)) as {
    timestamps?: unknown;
    filename?: string;
    creditJobId?: string;
  } | null;
  const user = await currentUser(req, env);
  const creditJobId =
    typeof body?.creditJobId === "string" && body.creditJobId.length > 0
      ? body.creditJobId
      : undefined;
  // Paid-export entitlements: Pro, the transcript's own credit job, or an
  // active credit pack — the pack is what the 402 upgrade prompt sells as
  // unlocking SRT/VTT export, so it must unlock without a credit job id.
  const segments = checkedTrack(body?.timestamps);
  if (!segments.length) {
    return errorJson("Check the timing before exporting. You can still download TXT.", 400,
      { reason: "invalid_timing", upgradeEligible: false });
  }
  const creditAccess = Boolean(user && !isPro(user) &&
    ((creditJobId && await canAccessCreditJob(env, user.id, creditJobId)) ||
      await hasActiveCreditPack(env, user.id)));
  if (!user || (!isPro(user) && !creditAccess)) {
    return upgradeRequired("srt_export", user ? "free" : "anonymous");
  }

  const srt = segmentsToSrt(segments);
  const filename = (typeof body?.filename === "string" && body.filename || "transcript").replace(/[^a-z0-9_-]/gi, "_").slice(0, 80);
  return new Response(srt, {
    status: 200,
    headers: {
      "content-type": "application/x-subrip; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}.srt"`,
    },
  });
}
