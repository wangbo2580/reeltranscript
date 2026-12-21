"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FEEDBACK_OPEN_EVENT,
  submitFeedback,
  type FeedbackCategory,
  type FeedbackFrequency,
  type FeedbackPayload,
  type OpenFeedbackDetail,
  type FeedbackValueSignal,
} from "@/lib/feedback";
import { trackEvent } from "@/lib/analytics";
import { useAuth } from "@/lib/useAuth";

const CATEGORY_OPTIONS: Array<{
  value: FeedbackCategory;
  label: string;
  hint: string;
}> = [
  { value: "transcript_quality", label: "Transcript quality", hint: "Wrong or missing words" },
  { value: "translation_quality", label: "Translation quality", hint: "Meaning, tone, or language" },
  { value: "product_idea", label: "Feature idea", hint: "A workflow you need" },
  { value: "service_request", label: "Service request", hint: "Help beyond one transcript" },
  { value: "account_or_billing", label: "Account or billing", hint: "Access, plan, or payment" },
  { value: "bug", label: "Something broke", hint: "Unexpected behavior" },
  { value: "other", label: "Something else", hint: "Anything not listed" },
];

const FREQUENCIES: Array<{ value: FeedbackFrequency; label: string }> = [
  { value: "once", label: "This once" },
  { value: "monthly", label: "Monthly" },
  { value: "weekly", label: "Weekly" },
  { value: "daily", label: "Daily" },
];

const VALUE_SIGNALS: Array<{ value: FeedbackValueSignal; label: string }> = [
  { value: "would_try", label: "I would try it" },
  { value: "regular_need", label: "I would rely on it" },
  { value: "would_pay", label: "I might pay if it works" },
];

function maskEmail(value: string): string {
  const [local, domain] = value.split("@");
  if (!local || !domain) return value;
  return `${local.slice(0, 1)}***@${domain}`;
}

function defaultCategory(pathname: string): FeedbackCategory {
  if (pathname.startsWith("/account") || pathname.startsWith("/pro")) return "account_or_billing";
  return "product_idea";
}

export function FeedbackWidget() {
  const pathname = usePathname();
  const auth = useAuth();
  const accountEmail = auth.authenticated ? (auth.email ?? null) : null;
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>(() => defaultCategory(pathname));
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [usageFrequency, setUsageFrequency] = useState<FeedbackFrequency | null>(null);
  const [valueSignal, setValueSignal] = useState<FeedbackValueSignal | null>(null);
  const [followUpConsent, setFollowUpConsent] = useState(false);
  const [useAccountEmail, setUseAccountEmail] = useState(false);
  const [website, setWebsite] = useState("");
  const [source, setSource] = useState<FeedbackPayload["context"]["source"]>("global_button");
  const [workflowMode, setWorkflowMode] = useState<FeedbackPayload["context"]["workflowMode"]>("site");
  const [platform, setPlatform] = useState<FeedbackPayload["context"]["platform"]>("unknown");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const discovery = category === "product_idea" || category === "service_request";

  const show = useCallback(
    (detail: OpenFeedbackDetail = {}) => {
      setCategory(detail.category ?? defaultCategory(pathname));
      setMessage(detail.message ?? "");
      setSource(detail.source ?? (pathname.startsWith("/account") ? "account" : "global_button"));
      setWorkflowMode(detail.workflowMode ?? (pathname.startsWith("/account") ? "account" : "site"));
      setPlatform(detail.platform ?? "unknown");
      setStatus("idle");
      setError("");
      setUsageFrequency(null);
      setValueSignal(null);
      setFollowUpConsent(false);
      setUseAccountEmail(false);
      setEmail("");
      setOpen(true);
      trackEvent("feedback_open", {
        category: detail.category ?? defaultCategory(pathname),
        surface: detail.source ?? "global_button",
      });
    },
    [pathname],
  );

  useEffect(() => {
    const onOpen = (event: Event) => show((event as CustomEvent<OpenFeedbackDetail>).detail ?? {});
    window.addEventListener(FEEDBACK_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(FEEDBACK_OPEN_EVENT, onOpen);
  }, [show]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => textareaRef.current?.focus(), 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled])",
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim() || status === "sending") return;
    if (followUpConsent && !useAccountEmail && !email.trim()) {
      setError("Add an email so we can follow up with you.");
      return;
    }
    setStatus("sending");
    setError("");
    const result = await submitFeedback({
      category,
      message,
      email: followUpConsent && !useAccountEmail ? email : undefined,
      followUpConsent,
      useAccountEmail: followUpConsent && useAccountEmail,
      usageFrequency: discovery ? (usageFrequency ?? undefined) : undefined,
      valueSignal: discovery ? (valueSignal ?? undefined) : undefined,
      website,
      context: { source, workflowMode, platform },
    });
    if (!result.ok) {
      setStatus("error");
      setError(result.error);
      return;
    }
    setStatus("success");
    setMessage("");
    setEmail("");
    setWebsite("");
    setUsageFrequency(null);
    setValueSignal(null);
    setFollowUpConsent(false);
    setUseAccountEmail(false);
  }

  if (pathname.startsWith("/admin/feedback")) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => show()}
        className="fixed bottom-3 right-3 max-sm:!px-3 sm:bottom-5 sm:right-5 z-[70] min-h-11 rounded-full border border-irislight/35 bg-overlay/95 px-4 py-2.5 text-[13px] font-semibold text-ink shadow-[0_16px_45px_rgba(0,0,0,0.38)] backdrop-blur transition hover:-translate-y-0.5 hover:border-irislight hover:bg-irisdeep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-irislight focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Ideas & feedback"
        data-testid="feedback-trigger"
      >
        <span className="hidden sm:inline">Ideas &amp; feedback</span>
        <span className="sm:hidden" aria-hidden="true">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 4h16v12H9l-5 4zM8 8h8M8 12h5" />
          </svg>
        </span>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) setOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rt-feedback-title"
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 shadow-2xl sm:max-w-2xl sm:rounded-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.1em] text-irislight">
                  Help shape ReelTranscript
                </p>
                <h2 id="rt-feedback-title" className="text-xl font-extrabold tracking-[-0.03em] text-ink">
                  What should ReelTranscript do next?
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Report a problem or describe a feature or service you wish existed. The job behind the
                  request helps us decide what to build.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-muted transition hover:border-irislight hover:text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-irislight"
              >
                Close
              </button>
            </div>

            {status === "success" ? (
              <div
                className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.07] p-5"
                role="status"
              >
                <p className="font-semibold text-emerald-300">Feedback received</p>
                <p className="mt-1 text-sm leading-6 text-muted">
                  {followUpConsent
                    ? "Thanks. If we need to understand the request better, we may email you."
                    : "Thanks. We saved the need, frequency, and value signal for product review."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setStatus("idle");
                  }}
                  className="mt-4 rounded-lg bg-iris px-4 py-2 text-sm font-semibold text-white transition hover:bg-irisdeep"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <fieldset>
                  <legend className="mb-2 text-xs font-semibold text-muted">What is this about?</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {CATEGORY_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setCategory(option.value)}
                        aria-pressed={category === option.value}
                        className={`rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-irislight sm:px-3.5 sm:py-3 ${
                          category === option.value
                            ? "border-irislight bg-iris/[0.12]"
                            : "border-linesub bg-canvas/45 hover:border-line"
                        }`}
                      >
                        <span className="block text-sm font-semibold text-body">{option.label}</span>
                        <span className="mt-0.5 block text-xs text-muted">{option.hint}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor="rt-feedback-message"
                    className="mb-1.5 block text-xs font-semibold text-muted"
                  >
                    {discovery
                      ? "What do you wish you could do, and why?"
                      : "What happened, and what did you expect?"}
                  </label>
                  <textarea
                    ref={textareaRef}
                    id="rt-feedback-message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    rows={3}
                    maxLength={2000}
                    required
                    placeholder={
                      discovery
                        ? "Example: turn a folder of weekly creator videos into searchable briefs for my team…"
                        : "Example: the transcript skipped the first sentence after the music intro…"
                    }
                    className="w-full resize-none rounded-xl border border-line bg-canvas px-3.5 py-3 text-body outline-none transition placeholder:text-faint focus:border-irislight focus:ring-2 focus:ring-iris/20"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-3 text-[11px] text-faint">
                    <span>Do not include passwords, payment details, or private video content.</span>
                    <span>{message.length}/2000</span>
                  </div>
                </div>

                {discovery ? (
                  <div className="grid gap-4 rounded-xl border border-linesub bg-canvas/45 p-4 sm:grid-cols-2">
                    <fieldset>
                      <legend className="mb-2 text-xs font-semibold text-muted">
                        How often would this help?
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {FREQUENCIES.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setUsageFrequency(option.value)}
                            aria-pressed={usageFrequency === option.value}
                            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${usageFrequency === option.value ? "border-irislight bg-iris text-white" : "border-line text-muted hover:border-irislight hover:text-body"}`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset>
                      <legend className="mb-2 text-xs font-semibold text-muted">If it worked well…</legend>
                      <div className="flex flex-wrap gap-2">
                        {VALUE_SIGNALS.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setValueSignal(option.value)}
                            aria-pressed={valueSignal === option.value}
                            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${valueSignal === option.value ? "border-irislight bg-iris/[0.15] text-body" : "border-line text-muted hover:border-irislight hover:text-body"}`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                ) : null}

                <div className="rounded-xl border border-irislight/20 bg-iris/[0.06] p-4">
                  <label className="flex cursor-pointer items-start gap-3 text-sm text-body">
                    <input
                      type="checkbox"
                      checked={followUpConsent}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setFollowUpConsent(checked);
                        setUseAccountEmail(checked && Boolean(accountEmail));
                      }}
                      className="mt-0.5 h-4 w-4 accent-iris"
                    />
                    <span>
                      <strong>Open to a short follow-up?</strong>
                      <span className="mt-0.5 block text-xs leading-5 text-muted">
                        Let us email you only about this feedback, so we can understand the need or invite you
                        to test it.
                      </span>
                    </span>
                  </label>
                  {followUpConsent ? (
                    <div className="mt-3">
                      {accountEmail ? (
                        <label className="mb-3 flex cursor-pointer items-center gap-2 text-xs text-muted">
                          <input
                            type="checkbox"
                            checked={useAccountEmail}
                            onChange={(event) => setUseAccountEmail(event.target.checked)}
                            className="h-4 w-4 accent-iris"
                          />
                          <span>
                            Use my signed-in account email:{" "}
                            <strong className="text-body">{maskEmail(accountEmail)}</strong>
                          </span>
                        </label>
                      ) : null}
                      {!useAccountEmail ? (
                        <>
                          <label
                            htmlFor="rt-feedback-email"
                            className="mb-1.5 block text-xs font-semibold text-muted"
                          >
                            Reply email
                          </label>
                          <input
                            id="rt-feedback-email"
                            type="email"
                            required
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            autoComplete="email"
                            placeholder="you@example.com"
                            className="w-full rounded-xl border border-line bg-canvas px-3.5 py-3 text-body outline-none transition placeholder:text-faint focus:border-irislight focus:ring-2 focus:ring-iris/20"
                          />
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div
                  className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"
                  aria-hidden="true"
                >
                  <label htmlFor="rt-feedback-website">Website</label>
                  <input
                    id="rt-feedback-website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                  />
                </div>

                {error ? (
                  <p className="text-sm text-red-400" role="alert">
                    {error}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={
                    status === "sending" ||
                    !message.trim() ||
                    (followUpConsent && !useAccountEmail && !email.trim())
                  }
                  className="w-full rounded-xl bg-iris px-4 py-3 text-sm font-semibold text-white transition hover:bg-irisdeep disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {status === "sending" ? "Sending…" : discovery ? "Share this request" : "Send feedback"}
                </button>
                <p className="text-center text-[11px] leading-5 text-faint">
                  Current page and basic device context are included. Your email is stored only when you opt
                  into follow-up. See our{" "}
                  <Link href="/privacy" className="text-irislight underline underline-offset-2">
                    Privacy Policy
                  </Link>
                  .
                </p>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
