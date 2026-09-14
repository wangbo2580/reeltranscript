"use client";

import { openFeedback } from "@/lib/feedback";
import { trackEvent } from "@/lib/analytics";

export function ApiInterestCta() {
  function handleClick() {
    trackEvent("api_interest_click", {
      surface: "tiktok_transcript_api",
      outcome: "feedback_opened",
    });
    openFeedback({
      category: "product_idea",
      source: "global_button",
      workflowMode: "site",
      platform: "tiktok",
      message:
        "I need TikTok transcript API access. Expected volume and workflow: ",
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-5 text-sm font-semibold text-white transition-colors hover:bg-irisdeep"
    >
      Request API early access
    </button>
  );
}
