"use client";
import { ScriptReview } from "@/components/results/ScriptReview";
import { QuoteSearch, Takeaway } from "./TranscriptTakeaway";
import { formatTimestamp } from "@/lib/time";
import { JobWait } from "./JobWait";
import type { JobStage } from "@/lib/job-progress";
import { checkPrevious, balances, resetLabel, submitMedia, type Balances } from "@/lib/client-job";
import { bringToStudio, createTrial } from "@/lib/studio";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { currentFunnelAttribution, failureCategory, trackEvent, trackReturningUse } from "@/lib/analytics";
import { PRICE, RESULT_DISCLAIMER } from "@/lib/site";
import { loadHistory, addHistory, clearHistory, hasPriorDayHistory, type HistoryItem } from "@/lib/history";
import { useAuth } from "@/lib/useAuth";
import { analyzeTranscript, detectPlatform, type ScriptAnalysis } from "@/lib/script-analysis";
import { ScriptAnalysisPanel } from "@/components/results/ScriptAnalysisPanel";
import { TranscriptBody, type TranscriptViewMode } from "@/components/results/TranscriptBody";
import { inspectReel, reelTrack } from "@/lib/instagram";
import { CaptionComparison } from "@/components/results/CaptionComparison";
import { ReelReview } from "@/components/results/ReelReview";
import { checkShare } from "@/lib/tiktok-check";
import { parseSocialUrl } from "@/lib/media-url";
import { transcriptSegmentsToSubtitle } from "@/lib/transcript-subtitles";
import { TRANSLATION_LANGUAGES, type TranslatedSegment, type TranslationLanguage } from "@/lib/translation";
import type { SavedTranslationDraft } from "@/lib/saved-translation";
import { TranslationPanel } from "@/components/results/TranslationPanel";
import { TranscriptFeedback } from "@/components/feedback/TranscriptFeedback";
import { ResearchPack } from "@/components/results/ResearchPack";
import {
  clearPendingLibrarySave,
  loadPendingLibrarySave,
  rememberPendingLibrarySave,
  type PendingLibrarySave,
} from "@/lib/pending-library-save";
import {
  canResumePaidSingleWorkflow,
  clearPendingWorkflow,
  loadPendingWorkflow,
  rememberPendingWorkflow,
} from "@/lib/pending-workflow";

type TranscriptResult = {
  libraryId?: string | null;
  transcript: string;
  revision?: number;
  originalTranscript?: string;
  originalTimestamps?: TranscriptResult["timestamps"];
  timing?: "available" | "review" | "unavailable";
  chargedMinutes?: number;
  language?: string;
  timestamps?: Array<{ start: number; end: number; text: string }>;
  durationSec?: number;
  creditJobId?: string | null;
  telemetry?: {
    platform: "tiktok" | "instagram" | "facebook" | "upload";
    provider: "tikwm" | "rapidapi" | "upload" | "unknown";
    workflowMode: "single" | "batch";
  };
};

type TranscriptError = {
  error?: string;
  stage?: "resolver" | "transcription" | "duration_gate" | "quota" | "translation";
  reason?: string;
  upgradeEligible?: boolean;
  creditPackEligible?: boolean;
};

type TranslationResult = {
  translatedSegments: TranslatedSegment[];
  targetLanguage: TranslationLanguage;
  provider: "qwen_mt";
};

type UsageInfo = {
  plan?: "free" | "pro";
  credits?: Balances["credits"];
  resetAt?: string;
  remainingSeconds?: number;
  pro?: boolean;
  dailyLimit?: number;
  usedToday?: number;
  remaining?: number;
};

type Status = "idle" | "loading" | "error" | "done";

type LibrarySaveResponse = { id?: string; duplicate?: boolean; error?: string };

async function postLibrarySave(
  payload: Pick<
    PendingLibrarySave,
    | "sourceUrl"
    | "platform"
    | "transcript"
    | "language"
    | "timestamps"
    | "analysis"
    | "creditJobId"
    | "originalTranscript"
    | "originalTimestamps"
  >,
): Promise<LibrarySaveResponse> {
  const response = await fetch("/api/library", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = (await response.json().catch(() => null)) as LibrarySaveResponse | null;
  if (!response.ok) throw new Error(body?.error || "Could not save this transcript.");
  return body ?? {};
}

async function putTranslationDraft(id: string, draft: SavedTranslationDraft): Promise<void> {
  const response = await fetch(`/api/library/${encodeURIComponent(id)}/translation`, {
    method: "PUT",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(draft),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || "Could not save your bilingual draft.");
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}

type Props = {
  checkedUrl?: string;
  placeholder?: string;
  compact?: boolean;
  /** "script" puts the structure draft first and adds CSV/JSON export. */
  mode?: "transcript" | "script" | "subtitle" | "translator";
  /** Analytics location label; defaults from `compact`. */
  trackLocation?: string;
  defaultTargetLanguage?: TranslationLanguage;
  defaultViewMode?: TranscriptViewMode;
};

export function TranscribeTool({
  checkedUrl,
  placeholder = "https://www.tiktok.com/@creator/video/...",
  compact = false,
  mode = "transcript",
  trackLocation,
  defaultTargetLanguage = "English",
  defaultViewMode = "plain",
}: Props) {
  const [url, setUrl] = useState(checkedUrl ?? "");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string>("");
  const [result, setResult] = useState<TranscriptResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedSubtitleFormat, setCopiedSubtitleFormat] = useState<"srt" | "vtt" | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const auth = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [downloadingFormat, setDownloadingFormat] = useState<"srt" | "vtt" | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [analysis, setAnalysis] = useState<ScriptAnalysis | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [savedLibraryId, setSavedLibraryId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<TranscriptViewMode>(defaultViewMode);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<TranslationLanguage>(defaultTargetLanguage);
  const [translationStatus, setTranslationStatus] = useState<Status>("idle");
  const [translationError, setTranslationError] = useState("");
  const [translationFailureReason, setTranslationFailureReason] = useState<string | null>(null);
  const [options, toggleOptions] = useState(false);
  const [sound, setSound] = useState("auto");
  const [subtitles, wantSubtitles] = useState(false);
  const [remember, keep] = useState(false);
  const [resumeMessage, resume] = useState("");
  const busy = useRef(false);
  const [translationResult, setTranslationResult] = useState<TranslationResult | null>(null);
  const [savedTranslationLanguage, setSavedTranslationLanguage] = useState<TranslationLanguage | null>(null);
  const [upgradeRecovery, setUpgradeRecovery] = useState<{
    reason: string;
    proEligible: boolean;
    creditPackEligible: boolean;
  } | null>(null);
  const [technicalRecovery, setTechnicalRecovery] = useState<string | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [upgradeNudgeDismissed, setUpgradeNudgeDismissed] = useState(false);
  const resumedSave = useRef(false);
  const resumedPaidWorkflow = useRef(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const reveal = useRef(false);
  const [stage, setStage] = useState<JobStage>("checking");
  const [saveOnFinish, setSaveOnFinish] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState("");
  const [checkingReceipt, setCheckingReceipt] = useState(false);
  const [completedInput, setCompletedInput] = useState("");
  const [copyError, setCopyError] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const reviewCopy = pathname === "/instagram-transcript-generator" || pathname === "/tiktok-transcript-with-timestamps";
  const reelTranslator = pathname === "/instagram-reel-translator";
  const captionExtractor = pathname === "/tiktok-caption-extractor";
  const reelCaptions = reelTranslator || pathname === "/instagram-subtitle-downloader";
  const instagram = reelCaptions || pathname === "/instagram-transcript-not-working" ||
    pathname === "/instagram-transcript-generator";
  const reel = instagram ? inspectReel(url) : null;
  const mobileShare = pathname === "/" || pathname === "/reeltranscript" || pathname === "/tiktok-transcript-generator";
  const share = mobileShare || pathname === "/instagram-transcript-generator" ? checkShare(url) : null;
  const single = share?.links.length === 1 && !share.skipped ? share.links[0] : undefined;
  const ambiguous = !!share && (share.tooLong || share.links.length > 1 || (share.links.length > 0 && share.skipped > 0));
  const direct = mobileShare && !ambiguous ? parseSocialUrl(url) : null;
  const viaReel = mobileShare ? inspectReel(url).url : undefined;
  const submission = checkedUrl ?? (reel ? reel.url ?? "" : mobileShare ? single ?? viaReel ?? (direct && !/\s/.test(url.trim()) ? direct.url : "") : url);
  const otherPlatform = (pathname === "/instagram-transcript-generator" && single) ||
    (pathname === "/tiktok-transcript-generator" && (viaReel || direct?.platform === "instagram"));
  const isExtractor = mode === "script";
  const isSubtitle = mode === "subtitle";
  const isTranslator = mode === "translator";
  const track =
    trackLocation ??
    (isExtractor
      ? "script_extractor"
      : isSubtitle
        ? "subtitle_downloader"
        : isTranslator
          ? "tiktok_translator"
          : compact
            ? "seo_page"
            : "hero");
  const idPrefix = isExtractor ? "ext" : isSubtitle ? "sub" : isTranslator ? "tr" : compact ? "seo" : "hero";
  const showHistory = !compact;
  const inputKey = JSON.stringify([submission, sound, subtitles, isTranslator && targetLanguage]);
  const ready = status === "done" && result && completedInput === inputKey;
  const waiting = status === "loading" || translationStatus === "loading";

  function openResult() {
    resultRef.current?.focus({ preventScroll: true });
    resultRef.current?.scrollIntoView({ block: "start" });
  }

  useEffect(() => {
    if (!reveal.current || (status !== "done" && status !== "error")) return;
    reveal.current = false;
    const form = formRef.current?.getBoundingClientRect();
    // Do not pull a reader back if they have moved away from the form.
    if (!form || form.bottom < 0 || form.top > window.innerHeight) return;
    const target = status === "done" ? resultRef.current : errorRef.current;
    if (target && target.getBoundingClientRect().top > window.innerHeight - 200) {
      target.scrollIntoView({ block: "start" });
    }
  }, [status]);

  useEffect(() => {
    // History is intentionally browser-only and loaded after hydration.
    if (!showHistory) return;
    const timer = window.setTimeout(() => {
      try {
        const enabled = localStorage.getItem("rt-history-opt") === "1";
        keep(enabled);
        setHistory(enabled ? loadHistory().filter((h) => h.owner === (auth.userId || "guest")) : []);
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, [showHistory, auth.userId]);

  useEffect(() => {
    // Daily free allowance comes from the server so the displayed count matches
    // what /api/transcribe enforces.
    const controller = new AbortController();
    fetch("/api/usage", { credentials: "include", cache: "no-store", signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<UsageInfo>) : null))
      .then((body) => {
        if (body && !controller.signal.aborted) setUsage(body);
      })
      .catch(() => {
        // The remaining-count line is informational only; ignore lookup failures.
      });
    return () => controller.abort();
  }, []);

  function refreshBalance() {
    void balances()
      .then(setUsage)
      .catch(() => {});
  }

  useEffect(() => {
    if (auth.loading || !auth.authenticated || resumedSave.current) return;
    const pending = loadPendingLibrarySave(window.location.pathname);
    if (!pending) return;
    resumedSave.current = true;
    void Promise.resolve().then(async () => {
      setResult({
        transcript: pending.transcript,
        creditJobId: pending.creditJobId,
        originalTranscript: pending.originalTranscript,
        originalTimestamps: pending.originalTimestamps,
        language: pending.language,
        timestamps: pending.timestamps,
      });
      setSourceUrl(pending.sourceUrl);
      setAnalysis(pending.analysis);
      setStatus("done");
      if (pending.translationDraft) {
        setTranslationResult({
          translatedSegments: pending.translationDraft.segments,
          targetLanguage: pending.translationDraft.targetLanguage,
          provider: "qwen_mt",
        });
        setTranslationStatus("done");
      }
      setSaving(true);
      setSaveMessage("Finishing the save you requested…");
      try {
        const body = await postLibrarySave(pending);
        if (pending.translationDraft) {
          if (!body.id)
            throw new Error(
              "The transcript was saved, but its Library ID was not returned. The bilingual draft was not saved.",
            );
          await putTranslationDraft(body.id, pending.translationDraft);
          setSavedTranslationLanguage(pending.translationDraft.targetLanguage);
        }
        clearPendingLibrarySave();
        setSavedLibraryId(body.id ?? "saved");
        setSaveMessage(
          pending.translationDraft
            ? "Transcript and edited bilingual draft saved to your Library."
            : body.duplicate
              ? "Already saved in your Library."
              : "Saved to your Library.",
        );
        trackEvent("library_save", {
          platform: pending.platform,
          surface: track,
          workflow_mode: "single",
          resumed_after_login: true,
          duplicate: Boolean(body.duplicate),
          outcome: "succeeded",
        });
      } catch (cause) {
        setSaveMessage(cause instanceof Error ? cause.message : "Could not save this transcript.");
        trackEvent("library_save", {
          platform: pending.platform,
          surface: track,
          workflow_mode: "single",
          resumed_after_login: true,
          outcome: "failed",
          failure_reason: "save_failed",
        });
      } finally {
        setSaving(false);
      }
    });
  }, [auth.authenticated, auth.loading, track]);

  useEffect(() => {
    if (auth.loading || !auth.authenticated || resumedPaidWorkflow.current) return;
    const requested = new URLSearchParams(window.location.search).get("resume_workflow");
    if (requested !== "single") return;
    const pending = loadPendingWorkflow(pathname);
    if (!pending || pending.kind !== "single" || !pending.sourceUrl) return;

    let active = true;
    let timer: number | undefined;
    void (async () => {
      let availableCreditMinutes = 0;
      if (auth.plan !== "pro") {
        const response = await fetch("/api/billing/status", {
          credentials: "include",
          cache: "no-store",
        }).catch(() => null);
        if (!response?.ok) return;
        const billing = (await response.json().catch(() => null)) as {
          credits?: { availableMinutes?: number };
        } | null;
        availableCreditMinutes = billing?.credits?.availableMinutes ?? 0;
      }
      if (!active || !canResumePaidSingleWorkflow(auth.plan, availableCreditMinutes)) return;
      resumedPaidWorkflow.current = true;
      trackEvent("paid_workflow_resumed", {
        workflow_mode: "single",
        failure_reason: pending.failureReason,
        surface: track,
        plan: auth.plan === "pro" ? (auth.planKind ?? "monthly") : "credits_200",
      });
      clearPendingWorkflow();

      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("resume_workflow");
      window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
      timer = window.setTimeout(() => {
        setUrl(pending.sourceUrl ?? "");
        resume("Your input is ready. Review your allowance and start when you’re ready.");
        try {
          const saved = JSON.parse(sessionStorage.getItem("rt-return") || "null");
          if (
            saved?.url === pending.sourceUrl &&
            saved.at > Date.now() - 900000 &&
            (!saved.owner || saved.owner === auth.userId)
          ) {
            setTargetLanguage(saved.language);
            if (saved.result) {
              setResult(saved.result);
              setSourceUrl(saved.url);
              setAnalysis(analyzeTranscript(saved.result.transcript, saved.result.timestamps));
              setStatus("done");
              resume("Your edited version is ready. Translate below without transcribing it again.");
            }
          }
          sessionStorage.removeItem("rt-return");
        } catch {}
        refreshBalance();
      }, 0);
    })();
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [auth.authenticated, auth.loading, auth.plan, auth.planKind, auth.userId, pathname, track]);

  function resetView() {
    setViewMode(defaultViewMode);
    setHighlight(null);
  }

  function handleSeek(segmentIndex: number) {
    setViewMode("timestamped");
    setHighlight(segmentIndex);
    requestAnimationFrame(() => {
      document
        .getElementById(`${idPrefix}-seg-${segmentIndex}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current || waiting || checkingReceipt) return;
    if (ambiguous || otherPlatform) return;
    if (ready) {
      openResult();
      return;
    }
    reveal.current = true;
    setCompletedInput("");
    setStage("checking");
    setUnconfirmed("");
    setCopyError(false);
    setCopied(false);
    const submittedUrl = submission;
    resume("");
    setError("");
    setUpgradeRecovery(null);
    setTechnicalRecovery(null);
    setUpgradeNudgeDismissed(false);
    setResult(null);
    setAnalysis(null);
    setSaveMessage("");
    setSavedLibraryId(null);
    setTranslationStatus("idle");
    setTranslationError("");
    setTranslationFailureReason(null);
    setTranslationResult(null);
    setSavedTranslationLanguage(null);
    resetView();

    const parsedUrl = parseSocialUrl(submittedUrl);
    const baseEvent = {
      platform: parsedUrl?.platform ?? "unknown",
      surface: track,
      workflow_mode: "single",
    } as const;
    if (!parsedUrl) {
      setStatus("error");
      setError(reel?.hint ?? "Please paste a valid TikTok, Instagram, or Facebook video URL.");
      if (reel) return; // Preflight is local, never count it as a resolver attempt.
      trackEvent("resolver_failed", {
        ...baseEvent,
        outcome: "failed",
        failure_reason: "invalid_source",
      });
      return;
    }
    if ((isSubtitle || isTranslator || captionExtractor) && parsedUrl.platform !== "tiktok") {
      setStatus("error");
      setError("This page accepts public TikTok video URLs only.");
      trackEvent("resolver_failed", {
        ...baseEvent,
        outcome: "failed",
        failure_reason: "wrong_platform",
      });
      return;
    }

    busy.current = true;
    setStatus("loading");
    const startedAt = performance.now();
    trackEvent("transcript_submit", { ...baseEvent, outcome: "started" });

    try {
      const res = await submitMedia({
        report: setStage,
        saveToLibrary: auth.plan === "pro" && saveOnFinish,
        url: parsedUrl.url,
        workflowMode: "single",
        subtitles: isSubtitle || isTranslator || reelCaptions || subtitles,
        languageHint: sound === "en" ? "en" : undefined,
        complexAudio: sound === "mixed",
        attribution: currentFunnelAttribution(pathname),
      });
      const body = (await res.json().catch(() => null)) as (TranscriptResult & TranscriptError) | null;
      if (!res.ok) {
        if (body?.reason === "pending" || body?.reason === "already_submitted" || (!body?.reason && res.status >= 500))
          setUnconfirmed(parsedUrl.url);
        const message =
          body?.error ||
          (res.status === 429
            ? "You've reached the current transcription allowance. Try again after it resets."
            : "Transcription failed. Please try another link.");
        setStatus("error");
        setError(message);
        refreshBalance();
        if (
          [
            "provider_download_failed",
            "provider_task_failed",
            "request_timeout",
            "poll_timeout",
            "network_error",
          ].includes(body?.reason ?? "")
        ) {
          setTechnicalRecovery(body?.reason ?? "unknown");
        }
        if (body?.reason === "empty_transcript" && (pathname === "/" || pathname === "/instagram-transcript-generator")) {
          setTechnicalRecovery("empty_transcript");
        }
        if (auth.plan !== "pro" && (body?.upgradeEligible || body?.creditPackEligible) && body.reason) {
          setUpgradeRecovery({
            reason: body.reason,
            proEligible: Boolean(body.upgradeEligible),
            creditPackEligible: Boolean(body.creditPackEligible),
          });
        }
        const eventName = body?.stage === "resolver" ? "resolver_failed" : "transcription_failed";
        trackEvent(eventName, {
          ...baseEvent,
          outcome: "failed",
          failure_reason: body?.reason || failureCategory(message, res.status),
          http_status: res.status,
        });
        return;
      }

      if (!body?.transcript?.trim()) throw new Error("Empty result");
      const data = instagram ? { ...body, timestamps: reelTrack(body) } : body;
      const nextAnalysis = analyzeTranscript(data.transcript, data.timestamps);
      setResult(data);
      setSourceUrl(parsedUrl.url);
      setAnalysis(nextAnalysis);
      setCompletedInput(inputKey);
      if (data.libraryId) setSavedLibraryId(data.libraryId);
      setStatus("done");
      refreshBalance();
      const eventContext = {
        ...baseEvent,
        provider: data.telemetry?.provider ?? "unknown",
      };
      trackEvent("resolver_succeeded", { ...eventContext, outcome: "succeeded" });
      trackEvent("transcription_started", { ...eventContext, outcome: "started" });
      trackEvent("transcription_completed", {
        ...eventContext,
        outcome: "succeeded",
        elapsed_ms: Math.round(performance.now() - startedAt),
        duration_sec: data.durationSec,
      });
      trackEvent("analysis_viewed", {
        ...eventContext,
        outcome: "viewed",
        evidence_coverage: Object.values(nextAnalysis).filter((item) => item.method === "matched").length / 5,
      });

      if (remember && showHistory) {
        const owner = auth.userId || "guest";
        trackReturningUse(hasPriorDayHistory(loadHistory().filter((item) => item.owner === owner)));
        setHistory(
          addHistory({
            url: parsedUrl.url,
            transcript: data.transcript,
            language: data.language,
            timestamps: data.timestamps,
            creditJobId: data.creditJobId,
            owner,
          }).filter((item) => item.owner === owner),
        );
      }

      if (isTranslator) await translateCurrentResult(data, targetLanguage);
    } catch {
      setStatus("error");
      setUnconfirmed(parsedUrl.url);
      const message = "No transcript was received. Check your history and allowance before submitting again.";
      setError(message);
      setTechnicalRecovery("network_error");
      trackEvent("transcription_failed", {
        ...baseEvent,
        outcome: "failed",
        failure_reason: failureCategory(message),
      });
    } finally {
      busy.current = false;
    }
  }

  async function translateCurrentResult(data: TranscriptResult, requestedLanguage: TranslationLanguage) {
    const eventContext = {
      platform: data.telemetry?.platform ?? "unknown",
      provider: data.telemetry?.provider ?? "unknown",
      surface: track,
      workflow_mode: "single",
    } as const;
    if (!data.timestamps?.length) {
      setTranslationStatus("error");
      setTranslationError("This transcript did not include reliable timestamps for aligned translation.");
      setTranslationFailureReason("timestamps_unavailable");
      trackEvent("translation_failed", {
        ...eventContext,
        target_language: requestedLanguage,
        outcome: "failed",
        failure_reason: "timestamps_unavailable",
      });
      return;
    }
    if (data.timestamps.length > 400 || data.timestamps.reduce((n, s) => n + s.text.length, 0) > 80000) {
      setTranslationStatus("error");
      setTranslationFailureReason("segment_limit");
      setTranslationError(
        "Translate at most 400 segments and 80,000 characters at once. Shorten your source first.",
      );
      return;
    }
    // A new submission still sees the previous render's translation until this handler returns.
    // Only reuse or replace a translation when acting on that same transcript.
    if (data === result && translationResult?.targetLanguage === requestedLanguage && translationStatus === "done") return;
    if (
      data === result &&
      translationResult &&
      translationResult.targetLanguage !== requestedLanguage &&
      !window.confirm("Changing language starts another translation. Keep the current version by cancelling.")
    )
      return;
    setTranslationStatus("loading");
    setSavedTranslationLanguage(null);
    setTranslationError("");
    setTranslationFailureReason(null);
    trackEvent("translation_started", {
      ...eventContext,
      target_language: requestedLanguage,
      outcome: "started",
    });
    const translationStartedAt = performance.now();
    let responseStatus: number | undefined;
    let responseReason: string | undefined;
    try {
      const translationResponse = await fetch("/api/translate", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          segments: data.timestamps,
          platform: data.telemetry?.platform ?? detectPlatform(sourceUrl),
          targetLanguage: requestedLanguage,
          creditJobId: data.creditJobId,
          attribution: currentFunnelAttribution(pathname),
        }),
      });
      responseStatus = translationResponse.status;
      const translationBody = (await translationResponse.json().catch(() => null)) as
        (TranslationResult & TranscriptError) | null;
      if (!translationResponse.ok || !translationBody?.translatedSegments?.length) {
        responseReason =
          translationBody?.reason ?? (translationResponse.ok ? "empty_translation" : undefined);
        throw new Error(translationBody?.error || "Translation did not return aligned subtitle segments.");
      }
      if (remember && showHistory) {
        const owner = auth.userId || "guest";
        const source = loadHistory().find(
          (h) =>
            h.owner === owner &&
            h.transcript === data.transcript &&
            h.creditJobId === data.creditJobId &&
            h.url === (data === result ? sourceUrl : parseSocialUrl(submission)?.url),
        );
        if (source) {
          const { translatedSegments, targetLanguage, provider } = translationBody;
          setHistory(
            addHistory({
              url: source.url,
              transcript: data.transcript,
              timestamps: data.timestamps,
              language: data.language,
              originalTranscript: data.originalTranscript,
              originalTimestamps: data.originalTimestamps,
              creditJobId: data.creditJobId,
              owner,
              translation: { translatedSegments, targetLanguage, provider },
            }).filter((h) => h.owner === owner),
          );
        }
      }
      setTranslationResult(translationBody);
      setTranslationStatus("done");
      trackEvent("translation_completed", {
        ...eventContext,
        provider: translationBody.provider,
        target_language: requestedLanguage,
        segment_count: translationBody.translatedSegments.length,
        elapsed_ms: Math.round(performance.now() - translationStartedAt),
        outcome: "succeeded",
      });
    } catch (translationCause) {
      const message =
        translationCause instanceof TypeError
          ? "Couldn't reach the translation service. Please try again."
          : translationCause instanceof Error
            ? translationCause.message
            : "Translation failed. Please try again.";
      const reason =
        responseReason ??
        (translationCause instanceof TypeError ? "network" : failureCategory(message, responseStatus));
      setTranslationStatus("error");
      setTranslationError(
        responseReason === "translation_size_limit"
          ? "Free translation covers 15,000 characters. Eligible paid jobs support 80,000 characters and 400 segments."
          : message,
      );
      setTranslationFailureReason(reason);
      trackEvent("translation_failed", {
        ...eventContext,
        target_language: requestedLanguage,
        outcome: "failed",
        failure_reason: reason,
        http_status: responseStatus,
      });
    }
  }

  function continueTranslationToUpgrade(plan: "monthly" | "credits_200") {
    if (!sourceUrl || !translationFailureReason) return;
    const parsedUrl = parseSocialUrl(sourceUrl);
    if (!parsedUrl) return;
    try {
      sessionStorage.setItem(
        "rt-return",
        JSON.stringify({
          at: Date.now(),
          url: parsedUrl.url,
          owner: auth.userId,
          language: targetLanguage,
          result,
        }),
      );
    } catch {
      setTranslationError("Download your edits before leaving. Device storage is unavailable.");
      return;
    }
    rememberPendingWorkflow({
      kind: "single",
      returnPath: pathname,
      sourceUrl: parsedUrl.url,
      failureReason: translationFailureReason,
    });
    trackEvent("limit_upgrade_click", {
      platform: parsedUrl.platform,
      surface: track,
      workflow_mode: "single",
      failure_reason: translationFailureReason,
      plan,
    });
    router.push(`/?checkout=${plan}#pricing`);
  }

  function continueToUpgrade(plan: "monthly" | "credits_200") {
    const parsedUrl = parseSocialUrl(submission);
    try {
      sessionStorage.setItem(
        "rt-return",
        JSON.stringify({ at: Date.now(), url: parsedUrl?.url, owner: auth.userId, language: targetLanguage }),
      );
    } catch {}
    if (!parsedUrl || !upgradeRecovery) return;
    if (plan === "monthly" && !upgradeRecovery.proEligible) return;
    if (plan === "credits_200" && !upgradeRecovery.creditPackEligible) return;
    rememberPendingWorkflow({
      kind: "single",
      returnPath: pathname,
      sourceUrl: parsedUrl.url,
      failureReason: upgradeRecovery.reason,
    });
    trackEvent("limit_upgrade_click", {
      platform: parsedUrl.platform,
      surface: track,
      workflow_mode: "single",
      failure_reason: upgradeRecovery.reason,
      plan,
    });
    router.push(`/?checkout=${plan}#pricing`);
  }

  function viewHistory(item: HistoryItem) {
    setResult({
      ...item,
      transcript: item.transcript,
      language: item.language,
      timestamps: item.timestamps,
    });
    setSourceUrl(item.url);
    setAnalysis(analyzeTranscript(item.transcript, item.timestamps));
    setStatus("done");
    setError("");
    setSaveMessage("");
    setSavedLibraryId(null);
    setTranslationResult(item.translation ?? null);
    if (item.translation) setTargetLanguage(item.translation.targetLanguage);
    setTranslationStatus(item.translation ? "done" : "idle");
    setTranslationFailureReason(null);
    setSavedTranslationLanguage(null);
    resetView();
    trackEvent("analysis_viewed", {
      platform: detectPlatform(item.url),
      surface: "local_history",
      workflow_mode: "single",
      outcome: "viewed",
    });
  }

  async function handleSave() {
    if (!result || !sourceUrl || !analysis) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const platform = detectPlatform(sourceUrl);
      const body = await postLibrarySave({
        sourceUrl,
        platform,
        transcript: result.transcript,
        language: result.language,
        timestamps: result.timestamps,
        creditJobId: result.creditJobId,
        originalTranscript: result.originalTranscript,
        originalTimestamps: result.originalTimestamps,
        analysis,
      });
      setSavedLibraryId(body.id ?? "saved");
      setSaveMessage(body.duplicate ? "Already saved in your Library." : "Saved to your Library.");
      trackEvent("library_save", {
        platform,
        surface: track,
        workflow_mode: "single",
        duplicate: Boolean(body.duplicate),
        outcome: "succeeded",
      });
    } catch (cause) {
      setSaveMessage(cause instanceof Error ? cause.message : "Could not save this transcript.");
      trackEvent("library_save", {
        platform: detectPlatform(sourceUrl),
        surface: track,
        workflow_mode: "single",
        outcome: "failed",
        failure_reason: "save_failed",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTranslation(draft: SavedTranslationDraft) {
    if (!result || !sourceUrl || !analysis || !auth.authenticated) {
      throw new Error("Sign in and finish a transcript before saving a bilingual draft.");
    }
    let libraryId = savedLibraryId;
    if (!libraryId || libraryId === "saved") {
      const body = await postLibrarySave({
        sourceUrl,
        platform: detectPlatform(sourceUrl),
        transcript: result.transcript,
        language: result.language,
        timestamps: result.timestamps,
        creditJobId: result.creditJobId,
        originalTranscript: result.originalTranscript,
        originalTimestamps: result.originalTimestamps,
        analysis,
      });
      if (!body.id)
        throw new Error(
          "The transcript was saved, but its Library ID was not returned. The bilingual draft was not saved.",
        );
      libraryId = body.id;
      setSavedLibraryId(libraryId);
    }
    try {
      await putTranslationDraft(libraryId, draft);
      setSavedTranslationLanguage(draft.targetLanguage);
      setSaveMessage("Transcript and edited bilingual draft saved to your Library.");
    } catch (cause) {
      setSaveMessage("Source transcript saved; bilingual draft could not be saved yet.");
      throw cause;
    }
  }

  function rememberSaveBeforeSignIn(translationDraft?: SavedTranslationDraft) {
    if (!result || !sourceUrl || !analysis) return;
    rememberPendingLibrarySave({
      returnPath: pathname,
      sourceUrl,
      platform: detectPlatform(sourceUrl),
      transcript: result.transcript,
      language: result.language,
      timestamps: result.timestamps,
      originalTranscript: result.originalTranscript,
      originalTimestamps: result.originalTimestamps,
      analysis,
      translationDraft,
    });
    trackEvent("library_save_intent", {
      platform: detectPlatform(sourceUrl),
      surface: track,
      workflow_mode: "single",
      login_state: "anonymous",
      outcome: "started",
    });
  }

  function startNextTranscript() {
    setUrl("");
    setStatus("idle");
    setError("");
    setResult(null);
    setAnalysis(null);
    setSourceUrl("");
    setSaveMessage("");
    setSavedLibraryId(null);
    setTranslationStatus("idle");
    setTranslationError("");
    setTranslationResult(null);
    setSavedTranslationLanguage(null);
    resetView();
    window.requestAnimationFrame(() => {
      const input = document.getElementById(`${idPrefix}-video-url`);
      input?.scrollIntoView({ behavior: "smooth", block: "center" });
      input?.focus();
    });
  }

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.transcript);
      setCopyError(false);
      setCopied(true);
      trackEvent("result_copy", {
        platform: detectPlatform(sourceUrl),
        surface: track,
        workflow_mode: "single",
        result_type: "transcript",
        outcome: "succeeded",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      if (reviewCopy) trackEvent("clipboard_write_failed", {surface:track,result_type:"transcript"});
      setCopyError(true);
      openResult();
    }
  }

  function handleCopySubtitle(format: "srt" | "vtt") {
    if (!result?.timestamps?.length || !subtitleExportUnlocked) return;
    const content = transcriptSegmentsToSubtitle(result.timestamps, format);
    navigator.clipboard.writeText(content).then(() => {
      setCopiedSubtitleFormat(format);
      trackEvent("result_copy", {
        platform: detectPlatform(sourceUrl),
        surface: track,
        workflow_mode: "single",
        result_type: "ai_transcribed_subtitle",
        format,
        outcome: "succeeded",
      });
      setTimeout(() => setCopiedSubtitleFormat(null), 2000);
    });
  }

  function handleDownloadTxt() {
    if (!result) return;
    try {
      downloadBlob(new Blob([result.transcript], { type: "text/plain;charset=utf-8" }), "transcript.txt");
    } catch {
      if(reviewCopy){
        trackEvent("export_failed",{surface:track,format:"txt"});
        setCopyError(true);
        return;
      }
      setError("Download unavailable. Copy the transcript instead.");
      return;
    }
    trackEvent("result_download", {
      platform: detectPlatform(sourceUrl),
      surface: track,
      workflow_mode: "single",
      format: "txt",
      outcome: "succeeded",
    });
  }

  function handleExportCsv() {
    if (!result || !analysis) return;
    const cell = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const header = ["source_url", "language", "hook", "problem", "solution", "proof", "cta", "transcript"];
    const row = [
      sourceUrl,
      result.language ?? "",
      analysis.hook.text,
      analysis.problem.text,
      analysis.solution.text,
      analysis.proof.text,
      analysis.cta.text,
      result.transcript,
    ]
      .map(cell)
      .join(",");
    downloadBlob(new Blob([`${header.join(",")}\n${row}`], { type: "text/csv;charset=utf-8" }), "script.csv");
    trackEvent("result_download", {
      platform: detectPlatform(sourceUrl),
      surface: track,
      workflow_mode: "single",
      format: "csv",
      outcome: "succeeded",
    });
  }

  function handleExportJson() {
    if (!result || !analysis) return;
    const payload = {
      sourceUrl,
      language: result.language ?? null,
      transcript: result.transcript,
      timestamps: result.timestamps ?? [],
      analysis,
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), "script.json");
    trackEvent("result_download", {
      platform: detectPlatform(sourceUrl),
      surface: track,
      workflow_mode: "single",
      format: "json",
      outcome: "succeeded",
    });
  }

  async function handleDownloadSubtitle(format: "srt" | "vtt") {
    if (!result?.timestamps?.length) return;
    setDownloadingFormat(format);
    try {
      if (isSubtitle) {
        const subtitle = transcriptSegmentsToSubtitle(result.timestamps, format);
        downloadBlob(
          new Blob([subtitle], {
            type: format === "srt" ? "application/x-subrip;charset=utf-8" : "text/vtt;charset=utf-8",
          }),
          `tiktok-subtitles.${format}`,
        );
        trackEvent("result_download", {
          platform: detectPlatform(sourceUrl),
          surface: track,
          workflow_mode: "single",
          format,
          result_type: "ai_transcribed_subtitle",
          outcome: "succeeded",
        });
        return;
      }
      const response = await fetch(`/api/export/${format}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          timestamps: result.timestamps,
          filename: "transcript",
          creditJobId: result.creditJobId,
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || `${format.toUpperCase()} export failed.`);
      }
      const blob = await response.blob();
      downloadBlob(blob, `transcript.${format}`);
      trackEvent("result_download", {
        platform: detectPlatform(sourceUrl),
        surface: track,
        workflow_mode: "single",
        format,
        outcome: "succeeded",
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : `${format.toUpperCase()} export failed.`);
      // A failed export must never have been counted as a download: record the
      // failure explicitly so the export funnel stays truthful.
      trackEvent("export_failed", {
        platform: detectPlatform(sourceUrl),
        surface: track,
        workflow_mode: "single",
        format,
        outcome: "failed",
        failure_reason: "export_failed",
      });
    } finally {
      setDownloadingFormat(null);
    }
  }

  // SRT/VTT export is a paid unlock: Pro accounts, or a credit-funded transcription.
  const subtitleExportUnlocked =
    isSubtitle ||
    auth.plan === "pro" ||
    Boolean(result?.creditJobId) ||
    (usage?.credits?.availableMinutes ?? 0) > 0;
  function revise(transcript: string, timestamps: NonNullable<TranscriptResult["timestamps"]>) {
    if (!result) return;
    const next = {
      ...result,
      originalTranscript: result.originalTranscript ?? result.transcript,
      originalTimestamps: result.originalTimestamps ?? result.timestamps,
      transcript,
      timestamps,
      revision: (result.revision ?? 1) + 1,
    };
    setResult(next);
    setAnalysis(analyzeTranscript(transcript, timestamps));
    setTranslationResult(null);
    setTranslationStatus("idle");
    setTranslationFailureReason(null);
    setSavedLibraryId(null);
    setSavedTranslationLanguage(null);
    setSaveMessage("Updated this version. Save to keep it in your Library.");
    if (remember && showHistory) {
      const owner = auth.userId || "guest";
      setHistory(
        addHistory({
          url: sourceUrl,
          owner,
          transcript,
          timestamps,
          language: next.language,
          creditJobId: next.creditJobId,
          originalTranscript: next.originalTranscript,
          originalTimestamps: next.originalTimestamps,
        }).filter((h) => h.owner === owner),
      );
    }
  }

  const transcriptBlock = result ? (
    <TranscriptBody
      key={sourceUrl + (result.originalTranscript ?? result.transcript)}
      transcript={result.transcript}
      creditJobId={result.creditJobId}
      reviewCopy={reviewCopy}
      freeSubtitles={isSubtitle}
      originalTranscript={result.originalTranscript}
      originalSegments={result.originalTimestamps}
      onRevision={revise}
      segments={result.timestamps}
      idPrefix={idPrefix}
      mode={viewMode}
      onModeChange={setViewMode}
      highlightIndex={highlight}
      analyticsProps={{
        platform: detectPlatform(sourceUrl),
        surface: track,
        workflow_mode: "single",
      }}
    />
  ) : null;

  const analysisBlock =
    analysis && !isSubtitle && !isTranslator ? (
      <ScriptAnalysisPanel analysis={analysis} onSeek={handleSeek} />
    ) : null;

  return (
    <div className="relative z-10 w-full">
      <form
        id="transcript-tool"
        ref={formRef}
        onSubmit={handleSubmit}
        className="rounded-2xl border border-iris/25 bg-surface/90 p-4 text-left shadow-[0_24px_80px_rgba(0,0,0,0.24)] backdrop-blur-xl sm:p-5"
      >
        <label
          htmlFor={`${idPrefix}-video-url`}
          className="mb-2.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-irislight"
        >
          {instagram ? "Public Instagram Reel link" : pathname === "/" ? "Public TikTok link" : "Video URL"}
        </label>
        <div
          className={`grid gap-2.5 sm:items-center ${
            isTranslator ? "sm:grid-cols-[minmax(0,1fr)_180px_220px]" : "sm:grid-cols-[minmax(0,1fr)_220px]"
          }`}
        >
          <input
            id={`${idPrefix}-video-url`}
            type={instagram || mobileShare ? "text" : "url"}
            inputMode="url"
            value={checkedUrl ?? url}
            onPaste={share && !checkedUrl ? (e) => {
              const pasted = e.clipboardData.getData("text");
              if (!/[\r\n]/.test(pasted)) return;
              e.preventDefault();
              const el = e.currentTarget;
              const start = el.selectionStart ?? 0;
              const end = el.selectionEnd ?? url.length;
              setUrl(url.slice(0, start) + pasted.replace(/[\r\n]+/g, " ") + url.slice(end));
              if (status === "error") { setStatus("idle"); setTechnicalRecovery(null); }
              setUpgradeRecovery(null);
            } : undefined}
            readOnly={!!checkedUrl}
            disabled={waiting || checkingReceipt}
            onChange={(e) => {
              setUrl(e.target.value);
              if (status === "error") {
                setStatus("idle");
                setTechnicalRecovery(null);
              }
              setUpgradeRecovery(null);
            }}
            placeholder={placeholder}
            aria-label="Video URL"
            className="min-h-12 min-w-0 w-full rounded-lg border-[1.5px] border-line bg-canvas/90 px-4 text-base text-body outline-none transition focus:border-iris focus:shadow-[0_0_0_3px_rgba(99,102,241,0.15)]"
          />
          {isTranslator ? (
            <div>
              <label htmlFor={`${idPrefix}-target-language`} className="sr-only">
                Translate to
              </label>
              <select
                id={`${idPrefix}-target-language`}
                disabled={waiting}
                value={targetLanguage}
                onChange={(event) => setTargetLanguage(event.target.value as TranslationLanguage)}
                className="min-h-12 w-full rounded-lg border-[1.5px] border-line bg-canvas/90 px-3 text-sm text-body outline-none transition focus:border-iris"
              >
                {TRANSLATION_LANGUAGES.map((language) => (
                  <option key={language} value={language}>
                    {language}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <button
            type="submit"
            disabled={waiting || checkingReceipt || ambiguous || !!otherPlatform}
            aria-busy={waiting}
            className="inline-flex min-h-[50px] w-full items-center justify-center whitespace-nowrap rounded-lg border border-irislight/35 bg-iris px-5 text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60"
          >
            {ready && !waiting ? "View transcript" : translationStatus === "loading"
              ? "Translating…"
              : status === "loading"
                ? "Transcribing…"
                : isExtractor
                  ? "Extract Script — Free"
                  : isSubtitle
                    ? "Create Subtitles — Free"
                    : isTranslator
                      ? "Translate TikTok — Free"
                      : "Get my transcript"}
          </button>
        </div>
        {share && url.trim() && <div aria-live="polite" className="mt-3 break-words text-sm leading-6 text-body">
          {ambiguous ? "Keep one video link and remove other addresses before submitting." :
           otherPlatform ? <span>Copy your link and paste it into the <Link className="text-irislight underline" href={single ? "/tiktok-transcript-generator" : "/instagram-transcript-generator"}>{single ? "TikTok transcript generator" : "Instagram Reel transcript generator"}</Link>. Nothing has been sent.</span> :
           mobileShare && (single || viaReel) ? <span>{single ? "TikTok" : "Instagram Reel"} detected. Only this address will be sent on submit: <span className="break-all text-irislight">{submission}</span></span> :
           mobileShare && !submission ? "Paste one public video link, including https://." : null}
        </div>}
        {waiting && (
          <JobWait
            key={translationStatus}
            stage={translationStatus === "loading" ? "translating" : stage}
          />
        )}
        {auth.plan === "pro" && !ready && (
          <label className="mt-2 flex min-h-10 items-center gap-2 text-sm text-body">
            <input type="checkbox" disabled={waiting} checked={saveOnFinish} onChange={e => setSaveOnFinish(e.target.checked)} />
            Save the original to my private Library on completion
          </label>
        )}
        {ready && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-iris/30 bg-iris/[0.08] px-3 py-2">
            <span role="status" className="text-sm font-semibold text-ink">Transcript ready</span>
            <button type="button" onClick={handleCopy} className="min-h-10 px-2 font-semibold text-irislight">
              {copied ? "Copied ✓" : "Copy transcript"}
            </button>
          </div>
        )}
        {ready && result?.libraryId === null && <p role="status">Private save failed. Copy your text or save again below.</p>}
        {ready && result?.libraryId && <Link href="/library" className="text-sm text-irislight underline">Saved to Library</Link>}
        {reel && !ambiguous && !otherPlatform && (
          <div className="mt-3 text-sm leading-6 text-muted">
            <p aria-live="polite">
              {url.trim() ? reel.hint : "On mobile, tap Share → Copy link. Example: instagram.com/reel/AbC123xyz/?igsh=…"}
            </p>
            {reel.url && <p className="break-all text-irislight">{reel.url}</p>}
            <p>
              Link checks run on this device without using a transcript.{" "}
              <Link className="text-irislight underline" href="/tools/mp3-to-text">
                Upload audio you have permission to use
              </Link>
            </p>
          </div>
        )}
        <button
          type="button"
          className="mt-1 flex min-h-11 w-full items-center justify-between text-sm text-body sm:hidden"
          aria-expanded={options}
          onClick={() => toggleOptions(!options)}
        >
          <span>Speech, timing &amp; history</span>
          <span>{options ? "−" : "+"}</span>
        </button>
        <div
          className={`mt-2 ${options ? "flex" : "hidden sm:flex"} flex-wrap items-center gap-x-4 text-left text-[13px] text-body`}
        >
          <label className="flex min-h-11 items-center gap-2">
            Speech
            <select
              className="min-h-11 max-w-full bg-canvas px-2 text-body"
              disabled={waiting}
              value={sound}
              onChange={(e) => setSound(e.target.value)}
            >
              <option value="auto">Auto-detect</option>
              <option value="en">Clear English</option>
              <option value="mixed">Mixed or noisy</option>
            </select>
          </label>
          {!isTranslator && !isSubtitle && !reelCaptions && (
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" disabled={waiting} checked={subtitles} onChange={(e) => wantSubtitles(e.target.checked)} />
              Prioritize subtitle timing
            </label>
          )}
          {showHistory && (
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                disabled={waiting}
                checked={remember}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  keep(enabled);
                  try {
                    localStorage.setItem("rt-history-opt", enabled ? "1" : "0");
                    if (!enabled) setHistory(clearHistory());
                  } catch {
                    keep(false);
                  }
                }}
              />
              Keep history on this device
            </label>
          )}
        </div>
      </form>
      <p role="status" className="mt-3 text-sm leading-6 text-muted">
        {usage?.pro
          ? `Pro · ${usage.remaining} videos and ${Math.floor((usage.remainingSeconds ?? 0) / 60)} min remaining this month`
          : usage
            ? `${usage.remaining} of ${usage.dailyLimit ?? 3} free today per IP · Up to 5 min each`
            : "No sign-up · 3 free per IP per day · Up to 5 min each"}
        {!!usage?.credits?.availableMinutes && (
          <>
            {" "}
            · {usage.credits.availableMinutes} pack minutes left{" "}
            {usage.credits.nextExpiryAt &&
              "· Next expiry " + new Date(usage.credits.nextExpiryAt).toLocaleDateString()}
          </>
        )}
        {(usage?.remaining === 0 || (usage?.pro && usage.remainingSeconds === 0)) && (
          <> · Resets {resetLabel(usage.resetAt)}</>
        )}
      </p>
      {(captionExtractor || reelTranslator) && (
        <CaptionComparison
          bilingual={reelTranslator}
          speech={reelTranslator && result?.timestamps?.length
            ? result.timestamps.map(segment => segment.text).join("\n")
            : result?.transcript}
        />
      )}
      {resumeMessage && (
        <p role="status" className="mt-2 text-sm text-irislight">
          {resumeMessage}
        </p>
      )}

      {result && status === "done" && (
        <p className="my-2 text-sm text-irislight" role="status">
          {!!result.chargedMinutes && `Charged ${result.chargedMinutes} pack minute(s). `}
          {!result.timestamps?.length
            ? "Timing unavailable. You can still edit, copy and download TXT."
            : result.timing === "review"
              ? "Review long subtitle lines against the recording."
              : ""}
        </p>
      )}
      {status === "error" && (
        <div ref={errorRef} className="mt-3 scroll-mt-24" role="alert">
          <p className="text-sm text-red-400">{error}</p>
          {unconfirmed && (
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <button type="button" className="min-h-11 rounded-lg border border-iris/50 px-3 text-irislight"
                disabled={checkingReceipt} onClick={async () => {
                  setCheckingReceipt(true);
                  const state = await checkPrevious(unconfirmed).catch(() => "unknown");
                  setCheckingReceipt(false);
                  setError(state === "processing" ? "Still processing. No new request sent."
                    : state === "completed" ? "Job finished. Check your device history or Library for a saved copy before retrying."
                    : state === "failed" ? "The previous attempt failed. You can retry this link."
                    : "Status unavailable. Check your allowance before retrying.");
                }}>{checkingReceipt ? "Checking…" : "Check status without resubmitting"}</button>
              {auth.authenticated && <Link className="text-irislight underline" href="/library">Open Library</Link>}
            </div>
          )}
          {pathname === "/" && unconfirmed && (
            <p className="mt-2 text-sm text-body">
              Keep this tab open and check the existing request above. If it stays pending, use
              Feedback with the approximate time and platform. Leave out private links and recordings.
            </p>
          )}
          {pathname === "/" && technicalRecovery && technicalRecovery !== "empty_transcript" && !unconfirmed && (
            <p className="mt-2 text-sm text-body">
              {technicalRecovery === "provider_task_failed"
                ? "Speech recognition stopped. Play the clip and listen for clear speech before trying again. Upgrading cannot repair this attempt."
                : technicalRecovery === "provider_download_failed"
                  ? "The media download failed. Check that the full clip plays while signed out."
                  : "The connection was interrupted. Check for a saved result before sending another request."}{" "}
              <Link className="underline" href="/tiktok-link-checker">Check a TikTok URL without transcribing</Link>
            </p>
          )}
          {pathname === "/instagram-transcript-generator" && technicalRecovery && technicalRecovery !== "empty_transcript" && (
            <p className="mt-2 text-sm text-body">
              {technicalRecovery==="provider_task_failed" && <strong>The speech service could not finish this task. Changing your plan will not repair this attempt. </strong>}
              Keep this tab open. If status is available, check it before retrying. For repeated failures, play the Reel signed out and listen for clear speech. <Link className="underline" href="/instagram-transcript-not-working">Check a Reel link</Link></p>
          )}
          {reel?.url && !technicalRecovery && !upgradeRecovery && (
            <p className="mt-2 text-sm text-muted">
              Your input is still above. Check the Reel in a signed-out browser, then paste a fresh public link
              or use the audio upload option above.
            </p>
          )}
          {upgradeRecovery ? (
            <div className="mt-3 rounded-xl border border-irislight/35 bg-iris/[0.08] p-4 text-left">
              <p className="text-sm font-semibold text-ink">Keep this video and continue after payment</p>
              <p className="mt-1 text-xs leading-5 text-muted">
                This task has not completed and will not use paid minutes. We keep the public video URL in
                this browser tab. Review it after checkout and choose when to continue. No automatic retry.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {upgradeRecovery.creditPackEligible ? (
                  <button
                    type="button"
                    onClick={() => continueToUpgrade("credits_200")}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg bg-iris px-4 text-sm font-semibold text-white transition hover:bg-irisdeep"
                  >
                    One-time 200 minutes — {PRICE.creditPack}
                  </button>
                ) : null}
                {upgradeRecovery.proEligible ? (
                  <button
                    type="button"
                    onClick={() => continueToUpgrade("monthly")}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-iris/50 px-4 text-sm font-semibold text-irislight transition hover:bg-iris/[0.08]"
                  >
                    Pro subscription — {PRICE.proMonthlyPerMo}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
          {technicalRecovery === "empty_transcript" || (pathname === "/" && technicalRecovery === "provider_download_failed" && !unconfirmed) ? (
            <div className="mt-3 rounded-xl border border-line bg-surface p-4 text-left text-sm text-body">
              {technicalRecovery === "provider_download_failed" ? (
                <p>
                  Keep your link here. If it plays but the service cannot fetch the audio, use a recording you have permission to share.
                  Choosing a file below starts a new request under your normal allowance. Changing plans cannot fix a blocked download.
                </p>
              ) : (
                <p>Play the clip with sound on. If you hear speech, try a clearer recording you have permission to use. A new upload uses your normal allowance. Upgrading cannot restore missing words.</p>
              )}
              <div className="mt-2 flex flex-wrap gap-x-4">
                <Link href={pathname === "/" ? "#upload" : "/tools/mp3-to-text"}
                  onClick={() => trackEvent("transcription_recovery_upload_click", { surface: track, failure_reason: technicalRecovery })}
                  className="inline-flex min-h-11 items-center text-irislight underline">
                  {technicalRecovery === "provider_download_failed" ? "Use audio on this page" : "Choose clearer audio"}
                </Link>
                {technicalRecovery === "provider_download_failed" && (
                  <>
                    <Link href="/tools/audio-extractor" target="_blank" rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center text-irislight underline">Extract audio from a saved video (new tab)</Link>
                    <Link href="/tools/mp3-to-text" target="_blank" rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center text-irislight underline">File limits and upload options</Link>
                    <button type="button" className="min-h-11 text-irislight underline" onClick={() => {
                      trackEvent("transcription_recovery_retry", { surface: track, failure_reason: technicalRecovery });
                      formRef.current?.requestSubmit();
                    }}>Retry this link</button>
                  </>
                )}
                {instagram && <Link href="/guides/instagram-reels-no-audio" className="inline-flex min-h-11 items-center text-irislight underline">Check a saved Reel locally</Link>}
                <button type="button" className="min-h-11 text-irislight underline" onClick={() => {
                  const field = formRef.current?.querySelector<HTMLInputElement>('input[type="url"],input[type="text"],input:not([type])');
                  field?.focus();
                  field?.select();
                }}>Edit the link</button>
              </div>
            </div>
          ) : technicalRecovery && !(pathname === "/" && unconfirmed) ? (
            <div className="mt-3 rounded-xl border border-line bg-surface p-4 text-left">
              <p className="text-sm font-semibold text-ink">Need another way to get the transcript?</p>
              <p className="mt-1 text-xs leading-5 text-muted">
                Check your allowance before retrying. You can also use an audio file
                if the media host keeps blocking access.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("transcription_recovery_retry", {
                      surface: track,
                      failure_reason: technicalRecovery,
                    });
                    formRef.current?.requestSubmit();
                  }}
                  className="inline-flex min-h-10 items-center rounded-lg border border-iris/50 px-4 text-sm font-semibold text-irislight transition hover:bg-iris/[0.08]"
                >
                  Retry this link
                </button>
                <Link
                  href="/tools/mp3-to-text"
                  onClick={() =>
                    trackEvent("transcription_recovery_upload_click", {
                      surface: track,
                      failure_reason: technicalRecovery,
                    })
                  }
                  className="inline-flex min-h-10 items-center rounded-lg border border-line px-4 text-sm font-semibold text-body transition hover:border-iris"
                >
                  Upload an audio file
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {status === "done" && result && (
        <div
          id="transcript-result"
          ref={resultRef}
          tabIndex={-1}
          className="mt-4 scroll-mt-24 rounded-2xl border border-line bg-surface/95 p-4 text-left shadow-[0_24px_80px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:p-6"
        >
          {copyError && <p role="alert">{reviewCopy ? "Could not transfer the text. Select it manually or try another option." : "Clipboard unavailable. Select the text below or download TXT."}</p>}
          {reviewCopy && copyError && <Takeaway kind="transcript" value={result.transcript} key={result.transcript} />}
          {reviewCopy && <details className="mt-2 mb-3 text-sm text-body">
            <summary className="cursor-pointer py-3 font-semibold text-irislight">Find a quote with context</summary>
            <QuoteSearch key={result.transcript} source={instagram ? "" : sourceUrl}
              lines={result.timestamps?.length ? result.timestamps.map(s=>({time:formatTimestamp(s.start),text:s.text})) :
                result.transcript.split(/\r?\n/).filter(Boolean).map(text=>({text}))}/>
          </details>}
          {pathname === "/instagram-transcript-generator" && (
            <ScriptReview key={"review:" + sourceUrl + result.transcript} url={sourceUrl} text={result.transcript} cues={result.timestamps} />
          )}
          {instagram && <ReelReview cues={result.timestamps ?? []} duration={result.durationSec} />}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">
              {isExtractor
                ? "Script structure"
                : isSubtitle
                  ? "AI-transcribed subtitles"
                  : isTranslator
                    ? `Bilingual transcript · ${targetLanguage}`
                    : "Transcript"}
              {result.language ? ` · ${result.language}` : ""}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
              >
                {copied ? "Copied ✓" : "Copy TXT"}
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
              >
                Download .txt
              </button>
              {isExtractor ? (
                <>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
                  >
                    Export .csv
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
                  >
                    Export .json
                  </button>
                </>
              ) : null}
              {result.timestamps?.length ? (
                <>
                  {(["srt", "vtt"] as const).map((format) => {
                    const locked = !subtitleExportUnlocked;
                    return (
                      <button
                        key={`copy-${format}`}
                        type="button"
                        disabled={locked}
                        title={
                          locked
                            ? "SRT/VTT copy unlocks with the 200-minute pack or Pro. TXT copy stays free."
                            : undefined
                        }
                        onClick={() => {
                          if (!locked) handleCopySubtitle(format);
                        }}
                        className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {locked
                          ? `🔒 Copy .${format}`
                          : copiedSubtitleFormat === format
                            ? "Copied ✓"
                            : `Copy .${format}`}
                      </button>
                    );
                  })}
                  {(["srt", "vtt"] as const).map((format) => {
                    const locked = !subtitleExportUnlocked;
                    return (
                      <button
                        key={format}
                        type="button"
                        disabled={locked || downloadingFormat !== null}
                        title={
                          locked
                            ? "SRT/VTT export unlocks with the 200-minute pack or Pro. TXT stays free."
                            : undefined
                        }
                        onClick={() => {
                          if (!locked) void handleDownloadSubtitle(format);
                        }}
                        className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {locked
                          ? `🔒 Download .${format}`
                          : downloadingFormat === format
                            ? "Preparing…"
                            : `Download .${format}`}
                      </button>
                    );
                  })}
                </>
              ) : null}
            </div>
          </div>

          {!subtitleExportUnlocked && result.timestamps?.length ? (
            <p className="mb-3 text-[11px] leading-5 text-muted">
              {`🔒 SRT/VTT subtitle copy and download are locked on the free plan. TXT copy and download stay free — unlock SRT/VTT with the 200-minute pack (${PRICE.creditPack}) or Pro (${PRICE.proMonthly}/month, ${PRICE.proAnnual}/year).`}{" "}
              <Link
                href="/#pricing"
                onClick={() =>
                  trackEvent("upgrade_cta_click", { plan: "credits_200", location: "locked_export_note" })
                }
                className="text-irislight underline decoration-dotted underline-offset-2"
              >
                See pricing
              </Link>
            </p>
          ) : null}

          {sourceUrl ? (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="mb-3 block max-w-full truncate text-[11px] text-muted underline decoration-linesub underline-offset-4"
            >
              Source: {sourceUrl}
            </a>
          ) : null}

          <div className="mb-5 rounded-xl border border-iris/35 bg-iris/[0.08] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-xl">
                <p className="text-sm font-semibold text-ink">
                  {savedLibraryId ? "Ready for your next session" : "Keep this result for next time"}
                </p>
                <p className="mt-1 text-xs leading-5 text-muted">
                  {auth.authenticated
                    ? "Save the source transcript here. Edited bilingual drafts have their own Save button below."
                    : "Sign in only after the result is ready. Your explicit save request will continue after Google sign-in."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {auth.authenticated ? (
                  <button
                    type="button"
                    disabled={saving || Boolean(savedLibraryId)}
                    onClick={() => void handleSave()}
                    className="rounded-lg bg-iris px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60"
                  >
                    {saving ? "Saving…" : savedLibraryId ? "Saved ✓" : "Save to Library"}
                  </button>
                ) : (
                  <a
                    href={`/api/auth/login?returnTo=${encodeURIComponent(`${pathname}#transcript-result`)}`}
                    onClick={() => rememberSaveBeforeSignIn()}
                    className="rounded-lg bg-iris px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-irisdeep"
                  >
                    Sign in & save
                  </a>
                )}
                {savedLibraryId ? (
                  <Link
                    href="/library"
                    className="rounded-lg border border-iris/50 px-3.5 py-2 text-xs font-semibold text-irislight"
                  >
                    Open Library
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={startNextTranscript}
                  className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted"
                >
                  Transcribe another
                </button>
              </div>
            </div>
            {saveMessage ? (
              <p className="mt-2 text-xs text-muted" role="status">
                {saveMessage}
              </p>
            ) : null}
          </div>

          {!subtitleExportUnlocked && !!result.timestamps?.length && !upgradeNudgeDismissed ? (
            <div className="mb-5 rounded-xl border border-iris/30 bg-iris/[0.06] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="max-w-xl">
                  <p className="text-sm font-semibold text-ink">Transcribing regularly?</p>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    {`The free plan covers 3 transcriptions a day for videos up to 5 minutes. Go further with a one-time 200-minute pack — ${PRICE.creditPack} — or Pro at ${PRICE.proMonthly}/month (${PRICE.proAnnual}/year). Paid plans also unlock SRT/VTT subtitle export.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUpgradeNudgeDismissed(true)}
                  aria-label="Dismiss upgrade suggestion"
                  className="shrink-0 rounded p-1 text-xs text-faint transition-colors hover:text-muted"
                >
                  ✕
                </button>
              </div>
              <div className="mt-3">
                <Link
                  href="/#pricing"
                  onClick={() =>
                    trackEvent("upgrade_cta_click", { plan: "credits_200", location: "result_upgrade_nudge" })
                  }
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-iris/50 px-4 text-sm font-semibold text-irislight transition hover:bg-iris/[0.08]"
                >
                  Compare plans
                </Link>
              </div>
            </div>
          ) : null}

          {isSubtitle ? (
            <p className="mb-3 rounded-lg border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2 text-xs leading-5 text-muted">
              Source type: AI transcription of the public video audio. Review names, music-heavy sections, and
              overlapping speech before publishing.
            </p>
          ) : null}

          {isTranslator ? (
            <p className="mb-3 rounded-lg border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2 text-xs leading-5 text-muted">
              Source type: AI transcription plus machine translation. Text shown inside the video frames is
              not translated. Review slang, names, claims, and calls to action.
            </p>
          ) : null}

          {isExtractor ? (
            <>
              {analysisBlock}
              <div className="mt-5 border-t border-linesub pt-4">{transcriptBlock}</div>
            </>
          ) : isTranslator ? (
            <details className="mt-4 rounded-lg border border-linesub px-3 py-2">
              <summary className="cursor-pointer text-xs font-semibold text-muted">
                View source transcript
              </summary>
              <div className="mt-3">{transcriptBlock}</div>
            </details>
          ) : (
            <>
              {transcriptBlock}
              {analysisBlock}
            </>
          )}
          {reelTranslator && result.timestamps?.length && !result.creditJobId && usage && !usage.pro ? (
            <p className="mt-4 text-sm text-muted">This transcript includes source text only. Load it in the comparison above to check your own translation.</p>
          ) : null}
          {(!isTranslator || translationStatus === "idle") &&
          (detectPlatform(sourceUrl) === "tiktok" || result.creditJobId || usage?.pro) &&
          result.timestamps?.length ? (
            <section
              className="mt-5 rounded-xl border border-iris/30 bg-iris/[0.06] p-4"
              aria-label="Continue to translation"
            >
              <h2 className="text-sm font-semibold text-ink">Continue with the same transcript</h2>
              <p className="mt-1 text-xs leading-5 text-muted">
                Translate these timed words without transcribing the video again. Review both languages before
                copying or exporting subtitles.{" "}
                {instagram ? "One translation per credit-funded transcript. Pro uses its existing allowance." : "Free translation: one video per day."}
              </p>
              {translationStatus !== "done" || usage?.pro ? (
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <label className="min-w-40 text-xs font-medium text-muted">
                    Translate to
                    <select
                      value={targetLanguage}
                      onChange={(event) => setTargetLanguage(event.target.value as TranslationLanguage)}
                      className="mt-1 block min-h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-body"
                    >
                      {TRANSLATION_LANGUAGES.map((language) => (
                        <option key={language} value={language}>
                          {language}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={translationStatus === "loading"}
                    onClick={() => void translateCurrentResult(result, targetLanguage)}
                    className="min-h-10 rounded-lg bg-iris px-4 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {translationStatus === "loading" ? "Translating…" : "Translate this result"}
                  </button>
                </div>
              ) : null}
            </section>
          ) : null}

          {translationStatus === "loading" ? (
            <div
              className="mt-4 rounded-xl border border-iris/25 bg-iris/[0.06] p-4 text-sm text-muted"
              role="status"
            >
              Translating each timed segment to {targetLanguage}…
            </div>
          ) : null}
          {translationStatus === "error" ? (
            <div className="mt-4" role="alert">
              <p className="text-sm text-red-400">{translationError}</p>
              {isTranslator &&
              result.timestamps?.length &&
              translationFailureReason !== "segment_limit" &&
              translationFailureReason !== "timestamps_unavailable" &&
              translationFailureReason !== "invalid_segments" &&
              translationFailureReason !== "invalid_target_language" &&
              translationFailureReason !== "translation_size_limit" &&
              translationFailureReason !== "daily_limit" &&
              translationFailureReason !== "credit_translation_used" ? (
                <button
                  type="button"
                  onClick={() => void translateCurrentResult(result, targetLanguage)}
                  className="mt-3 min-h-10 rounded-lg border border-iris/50 px-4 text-sm font-semibold text-irislight hover:bg-iris/[0.08]"
                >
                  Retry translation without transcribing again
                </button>
              ) : null}
              {isTranslator &&
                auth.plan !== "pro" &&
                !result.creditJobId &&
                sourceUrl &&
                (translationFailureReason === "daily_limit" ||
                  translationFailureReason === "translation_size_limit") && (
                  <button
                    type="button"
                    onClick={() => continueTranslationToUpgrade("monthly")}
                    className="mt-2 min-h-11 text-irislight"
                  >
                    Review Pro translation options
                  </button>
                )}
            </div>
          ) : null}
          {translationResult &&
            isTranslator &&
            usage?.pro &&
            targetLanguage !== translationResult.targetLanguage && (
              <button
                className="mt-3 min-h-11 text-irislight"
                onClick={() => void translateCurrentResult(result, targetLanguage)}
              >
                Translate current text to {targetLanguage}
              </button>
            )}
          {translationResult ? (
            <div className="mt-4">
              <TranslationPanel
                key={`${sourceUrl}:${translationResult.targetLanguage}`}
                initialSegments={translationResult.translatedSegments}
                allowPairCopy={pathname === "/translate-tiktok-from-russian"}
                referenceTimes={pathname === "/tiktok-translator" || pathname === "/translate-tiktok-video-to-english" || pathname === "/translate-tiktok-from-russian"
                  ? result.timestamps ?? [] : undefined}
                targetLanguage={translationResult.targetLanguage}
                initiallySaved={savedTranslationLanguage === translationResult.targetLanguage}
                onSave={
                  auth.authenticated
                    ? (segments) =>
                        handleSaveTranslation({
                          targetLanguage: translationResult.targetLanguage,
                          segments,
                        })
                    : undefined
                }
                signInHref={
                  auth.authenticated
                    ? undefined
                    : `/api/auth/login?returnTo=${encodeURIComponent(`${pathname}#transcript-result`)}`
                }
                onSignInSave={
                  auth.authenticated
                    ? undefined
                    : (segments) =>
                        rememberSaveBeforeSignIn({
                          targetLanguage: translationResult.targetLanguage,
                          segments,
                        })
                }
                analyticsProps={{
                  platform: detectPlatform(sourceUrl),
                  provider: translationResult.provider,
                  surface: track,
                  workflow_mode: "single",
                }}
              />
            </div>
          ) : null}

          {!isTranslator ? (
            <ResearchPack
              key={sourceUrl + result.transcript}
              sources={[
                {
                  url: sourceUrl,
                  status: "done",
                  transcript: result.transcript,
                  timestamps: result.timestamps,
                  analysis,
                },
              ]}
              surface="single"
            />
          ) : null}

          <TranscriptFeedback
            kind={isTranslator ? "translation" : "transcript"}
            platform={result.telemetry?.platform ?? "unknown"}
          />

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-linesub pt-4">
            {auth.authenticated ? (
              <button
                type="button"
                disabled={saving || Boolean(savedLibraryId)}
                onClick={() => void handleSave()}
                className="rounded-lg border border-iris/50 bg-iris/[0.08] px-3.5 py-2 text-xs font-semibold text-irislight disabled:opacity-60"
              >
                {saving ? "Saving…" : savedLibraryId ? "Saved ✓" : "Save to Library"}
              </button>
            ) : (
              <a
                href={`/api/auth/login?returnTo=${encodeURIComponent(`${pathname}#transcript-result`)}`}
                onClick={() => rememberSaveBeforeSignIn()}
                className="rounded-lg border border-iris/50 bg-iris/[0.08] px-3.5 py-2 text-xs font-semibold text-irislight"
              >
                Sign in & save
              </a>
            )}
            <Link
              href="/library"
              className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted"
            >
              Open Library
            </Link>
            <Link
              href="/batch"
              className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted"
            >
              Compare up to 10 videos
            </Link>
            <button
              className="min-h-11 rounded-lg border border-line px-3 text-sm text-body"
              onClick={() => {
                try {
                  sessionStorage.setItem(
                    "rt-compare",
                    JSON.stringify({
                      at: Date.now(),
                      owner: auth.userId,
                      row: {
                        url: sourceUrl,
                        transcript: result.transcript,
                        timestamps: result.timestamps,
                        analysis,
                        language: result.language,
                        creditJobId: result.creditJobId,
                        revision: result.revision ?? 1,
                        status: "done",
                      },
                    }),
                  );
                  router.push("/batch");
                } catch {
                  setSaveMessage("Device storage is unavailable. Download your work before leaving.");
                }
              }}
            >
              Compare with another video
            </button>
            {createTrial && (
              <button
                type="button"
                className="min-h-11 rounded-lg border border-iris/50 px-3 text-sm text-irislight"
                onClick={() =>
                  bringToStudio(
                    [{ url: sourceUrl, text: result.transcript, revision: result.revision ?? 1 }],
                    router.push,
                  )
                }
              >
                Use in Create
              </button>
            )}
            <button
              type="button"
              onClick={startNextTranscript}
              className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted"
            >
              Transcribe another
            </button>
          </div>
          <p className="mt-4 border-t border-linesub pt-3 text-[11px] text-muted">{RESULT_DISCLAIMER}</p>
        </div>
      )}

      {showHistory && history.length > 0 && (
        <div className="mt-4 rounded-xl border border-linesub bg-canvas/40 p-4 text-left">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
              Recent transcripts · saved on this device
            </span>
            <button
              type="button"
              onClick={() => setHistory(clearHistory())}
              className="text-[11px] text-faint transition-colors hover:text-muted"
            >
              Clear
            </button>
          </div>
          <ul className="flex flex-col divide-y divide-linesub">
            {history.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => viewHistory(item)}
                  className="flex w-full items-center justify-between gap-3 py-2 text-left"
                >
                  <span className="min-w-0 flex-1 truncate text-[13px] text-body">
                    {item.transcript.slice(0, 80) || item.url}
                  </span>
                  <span className="flex-shrink-0 text-[11px] text-faint">View</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
