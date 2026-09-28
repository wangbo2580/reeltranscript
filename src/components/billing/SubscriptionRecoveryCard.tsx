"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  submitFeedback,
  type FeedbackReason,
} from "@/lib/feedback";
import { trackEventOncePerSession, trackEvent } from "@/lib/analytics";

const CANCELLATION_REASONS: Array<{ value: FeedbackReason; label: string }> = [
  { value: "not_using_enough", label: "I did not use it often enough" },
  { value: "temporary_project_finished", label: "My project or research ended" },
  { value: "missing_feature", label: "A feature or workflow was missing" },
  { value: "quality_or_reliability", label: "Quality or reliability was not good enough" },
  { value: "price_or_value", label: "The value did not justify the price" },
  { value: "other", label: "Another reason" },
];

type Props = {
  accessEnds: string | null;
  portalLoading: boolean;
  onOpenPortal: () => void;
};

export function SubscriptionRecoveryCard({ accessEnds, portalLoading, onOpenPortal }: Props) {
  const [reason, setReason] = useState<FeedbackReason | null>(null);
  const [note, setNote] = useState("");
  const [followUpConsent, setFollowUpConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    trackEventOncePerSession("cancellation_recovery_view", {
      provider: "creem",
      location: "account",
    });
  }, []);

  async function submitReason() {
    if (!reason || status === "sending") return;
    setStatus("sending");
    setError("");
    const result = await submitFeedback({
      category: "account_or_billing",
      sentiment: -1,
      reason,
      message: note.trim() || undefined,
      followUpConsent,
      useAccountEmail: followUpConsent,
      context: {
        source: "account",
        workflowMode: "account",
        platform: "unknown",
      },
    });
    if (!result.ok) {
      setStatus("error");
      setError(result.error);
      return;
    }
    trackEvent("cancellation_reason_submitted", {
      provider: "creem",
      reason,
      follow_up_consent: followUpConsent,
    });
    setStatus("success");
  }

  return (
    <section className="mt-6 rounded-2xl border border-amber-300/30 bg-amber-300/[0.07] p-6" aria-labelledby="subscription-recovery-title">
      <p className="text-xs font-bold uppercase tracking-[0.08em] text-amber-200">
        Renewal canceled
      </p>
      <h2 id="subscription-recovery-title" className="mt-2 text-xl font-bold text-ink">
        Help us understand what stopped the renewal
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Your Pro access continues{accessEnds ? ` until ${accessEnds}` : " through the current billing period"}.
        Choose one reason below. A note is optional, and no payment details are collected.
      </p>

      {status === "success" ? (
        <div className="mt-5 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.07] p-4" role="status">
          <p className="font-semibold text-emerald-200">Thanks — your reason was saved.</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            You can keep using Pro until access ends. If you change your mind, open billing management to review the options Creem currently offers for this subscription.
          </p>
        </div>
      ) : (
        <>
          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-muted">What was the main reason?</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {CANCELLATION_REASONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setReason(option.value)}
                  aria-pressed={reason === option.value}
                  className={`min-h-11 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                    reason === option.value
                      ? "border-amber-200/60 bg-amber-200/10 text-ink"
                      : "border-line bg-canvas/45 text-muted hover:border-amber-200/40 hover:text-body"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>
          <label htmlFor="cancellation-note" className="mt-4 block text-xs font-semibold text-muted">
            Optional detail
          </label>
          <textarea
            id="cancellation-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            maxLength={600}
            placeholder="What would have made ReelTranscript worth renewing? Do not include payment details or private video content."
            className="mt-2 w-full resize-none rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm text-body outline-none placeholder:text-faint focus:border-amber-200/60"
          />
          <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-body">
            <input
              type="checkbox"
              checked={followUpConsent}
              onChange={(event) => setFollowUpConsent(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-iris"
            />
            <span>
              <strong>You may email my signed-in account about this answer.</strong>
              <span className="mt-0.5 block text-xs leading-5 text-muted">
                Optional. We will use it only to understand this cancellation or invite you to test a relevant fix.
              </span>
            </span>
          </label>
          {error ? <p className="mt-3 text-sm text-red-400" role="alert">{error}</p> : null}
          <button
            type="button"
            disabled={!reason || status === "sending"}
            onClick={() => void submitReason()}
            className="mt-4 min-h-11 rounded-lg bg-iris px-5 text-sm font-semibold text-white transition hover:bg-irisdeep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {status === "sending" ? "Saving…" : "Send reason"}
          </button>
        </>
      )}

      <div className="mt-5 flex flex-col gap-3 border-t border-amber-200/15 pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled={portalLoading}
          onClick={onOpenPortal}
          className="min-h-11 rounded-lg border border-amber-200/40 px-4 text-sm font-semibold text-amber-100 transition hover:bg-amber-200/10 disabled:opacity-60"
        >
          {portalLoading ? "Opening…" : "Review or resume billing"}
        </button>
        <Link
          href="/library"
          onClick={() => trackEvent("cancellation_value_cta_click", { destination: "library" })}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-4 text-sm font-semibold text-body"
        >
          Reopen saved work
        </Link>
      </div>
    </section>
  );
}
