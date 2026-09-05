"use client";

import { useState } from "react";
import { openFeedback, submitFeedback, type FeedbackPlatform, type FeedbackReason } from "@/lib/feedback";
import { trackEvent } from "@/lib/analytics";

type Props = {
  kind: "transcript" | "translation";
  platform?: FeedbackPlatform;
};

const TRANSCRIPT_REASONS: Array<{ value: FeedbackReason; label: string }> = [
  { value: "wrong_words", label: "Wrong words" },
  { value: "missing_sections", label: "Missing sections" },
  { value: "timestamps_off", label: "Timestamps are off" },
  { value: "wrong_language", label: "Wrong language" },
  { value: "other", label: "Something else" },
];

const TRANSLATION_REASONS: Array<{ value: FeedbackReason; label: string }> = [
  { value: "awkward_translation", label: "Sounds unnatural" },
  { value: "meaning_changed", label: "Meaning changed" },
  { value: "missing_sections", label: "Missing lines" },
  { value: "names_or_slang", label: "Names or slang" },
  { value: "other", label: "Something else" },
];

export function TranscriptFeedback({ kind, platform = "unknown" }: Props) {
  const [choice, setChoice] = useState<"yes" | "no" | null>(null);
  const [reason, setReason] = useState<FeedbackReason | null>(null);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const category = kind === "translation" ? "translation_quality" : "transcript_quality";
  const source = kind === "translation" ? "translation_result" : "transcript_result";
  const reasons = kind === "translation" ? TRANSLATION_REASONS : TRANSCRIPT_REASONS;

  async function sendPositive() {
    if (status === "sending") return;
    setChoice("yes");
    setStatus("sending");
    const result = await submitFeedback({
      category,
      sentiment: 1,
      reason: "saved_time",
      context: { source, workflowMode: "single", platform },
    });
    setStatus(result.ok ? "success" : "error");
  }

  async function sendNeedsWork() {
    if (!reason || status === "sending") return;
    setStatus("sending");
    const result = await submitFeedback({
      category,
      sentiment: -1,
      reason,
      message: note || undefined,
      context: { source, workflowMode: "single", platform },
    });
    setStatus(result.ok ? "success" : "error");
  }

  if (status === "success") {
    return (
      <div className="mt-5 flex flex-col gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200 sm:flex-row sm:items-center sm:justify-between">
        <span role="status">Thanks — this helps us prioritize the next reliability fix.</span>
        <button
          type="button"
          onClick={() => openFeedback({ category: "product_idea", source, workflowMode: "single", platform })}
          className="text-left text-xs font-semibold text-irislight underline underline-offset-2"
        >
          Tell us what you need next
        </button>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-xl border border-linesub bg-canvas/45 p-4" aria-label="Result feedback">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-body">
            {kind === "translation" ? "Did this translation preserve the meaning?" : "Did this transcript save you time?"}
          </p>
          <p className="mt-0.5 text-xs text-muted">One answer is enough. Add detail only when something needs work.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={status === "sending"}
            onClick={() => void sendPositive()}
            aria-pressed={choice === "yes"}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              choice === "yes" ? "border-emerald-300/50 bg-emerald-300/10 text-emerald-200" : "border-line text-muted hover:border-emerald-300/40 hover:text-body"
            }`}
          >
            Yes
          </button>
          <button
            type="button"
            onClick={() => {
              setChoice("no");
              setStatus("idle");
              trackEvent("feedback_detail_open", { category, surface: source });
            }}
            aria-pressed={choice === "no"}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              choice === "no" ? "border-amber-300/40 bg-amber-300/[0.08] text-amber-200" : "border-line text-muted hover:border-amber-300/30 hover:text-body"
            }`}
          >
            Needs work
          </button>
        </div>
      </div>

      {status === "error" && choice === "yes" ? (
        <p className="mt-3 text-xs text-red-400" role="alert">
          Could not send. Please try again.
        </p>
      ) : null}

      {choice === "no" ? (
        <div className="mt-4 border-t border-linesub pt-4">
          <p className="mb-2 text-xs font-semibold text-muted">What was the main issue?</p>
          <div className="flex flex-wrap gap-2">
            {reasons.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setReason(item.value)}
                aria-pressed={reason === item.value}
                className={`rounded-full border px-3 py-1.5 text-xs transition ${
                  reason === item.value
                    ? "border-irislight bg-iris/[0.12] text-body"
                    : "border-line text-muted hover:border-irislight/60 hover:text-body"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            maxLength={600}
            placeholder="Optional detail — do not paste private video content"
            className="mt-3 w-full resize-none rounded-lg border border-line bg-surface px-3 py-2 text-sm text-body outline-none placeholder:text-faint focus:border-irislight"
          />
          {status === "error" ? (
            <p className="mt-2 text-xs text-red-400" role="alert">
              Could not send. Please try again.
            </p>
          ) : null}
          <button
            type="button"
            disabled={!reason || status === "sending"}
            onClick={() => void sendNeedsWork()}
            className="mt-3 rounded-lg bg-iris px-4 py-2 text-xs font-semibold text-white transition hover:bg-irisdeep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {status === "sending" ? "Sending…" : "Send feedback"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
