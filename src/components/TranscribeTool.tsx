"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  currentFunnelAttribution,
  failureCategory,
  trackEvent,
  trackReturningUse,
} from "@/lib/analytics";
import { PRICE, RESULT_DISCLAIMER } from "@/lib/site";
import {
  loadHistory,
  addHistory,
  clearHistory,
  hasPriorDayHistory,
  type HistoryItem,
} from "@/lib/history";
import { useAuth } from "@/lib/useAuth";
import { analyzeTranscript, detectPlatform, type ScriptAnalysis } from "@/lib/script-analysis";
import { ScriptAnalysisPanel } from "@/components/results/ScriptAnalysisPanel";
import { TranscriptBody, type TranscriptViewMode } from "@/components/results/TranscriptBody";
import { parseSocialUrl } from "@/lib/media-url";
import { transcriptSegmentsToSubtitle } from "@/lib/transcript-subtitles";
import {
  TRANSLATION_LANGUAGES,
  type TranslatedSegment,
  type TranslationLanguage,
} from "@/lib/translation";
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
  transcript: string;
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
  pro?: boolean;
  dailyLimit?: number;
  usedToday?: number;
  remaining?: number;
};

type Status = "idle" | "loading" | "error" | "done";

type LibrarySaveResponse = { id?: string; duplicate?: boolean; error?: string };

async function postLibrarySave(payload: Pick<
  PendingLibrarySave,
  "sourceUrl" | "platform" | "transcript" | "language" | "timestamps" | "analysis"
>): Promise<LibrarySaveResponse> {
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
  placeholder = "https://www.tiktok.com/@creator/video/...",
  compact = false,
  mode = "transcript",
  trackLocation,
  defaultTargetLanguage = "English",
  defaultViewMode = "plain",
}: Props) {
  const [url, setUrl] = useState("");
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
  // undefined = checking/not checked; null = balance lookup failed.
  const [availableCreditMinutes, setAvailableCreditMinutes] = useState<number | null | undefined>(undefined);
  const [translationResult, setTranslationResult] = useState<TranslationResult | null>(null);
  const [savedTranslationLanguage, setSavedTranslationLanguage] = useState<TranslationLanguage | null>(null);
  const [upgradeRecovery, setUpgradeRecovery] = useState<{
    reason: string;
    proEligible: boolean;
    creditPackEligible: boolean;
  } | null>(null);
  const [technicalRecovery, setTechnicalRecovery] = useState<string | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [limitNotice, setLimitNotice] = useState<"quota" | "duration" | null>(null);
  const [upgradeNudgeDismissed, setUpgradeNudgeDismissed] = useState(false);
  const resumedSave = useRef(false);
  const resumedPaidWorkflow = useRef(false);
  const resumedSourceUrl = useRef<string | null>(null);
  const resumedUseCredits = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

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
  const idPrefix = isExtractor
    ? "ext"
    : isSubtitle
      ? "sub"
      : isTranslator
        ? "tr"
        : compact
          ? "seo"
          : "hero";
  const showHistory = !compact;

  useEffect(() => {
    // History is intentionally browser-only and loaded after hydration.
    if (!showHistory) return;
    const timer = window.setTimeout(() => setHistory(loadHistory()), 0);
    return () => window.clearTimeout(timer);
  }, [showHistory]);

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

  useEffect(() => {
    if (!isTranslator || !auth.authenticated || auth.plan === "pro" ||
      (translationFailureReason !== "daily_limit" && translationFailureReason !== "translation_size_limit")) return;
    const controller = new AbortController();
    void fetch("/api/billing/status", {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("Credit balance is unavailable");
      const body = (await response.json()) as { credits?: { availableMinutes?: number } };
      const minutes = body.credits?.availableMinutes;
      if (!controller.signal.aborted) {
        setAvailableCreditMinutes(typeof minutes === "number" && Number.isFinite(minutes) ? Math.max(0, minutes) : null);
      }
    }).catch((cause: unknown) => {
      if (!(cause instanceof DOMException && cause.name === "AbortError")) setAvailableCreditMinutes(null);
    });
    return () => controller.abort();
  }, [auth.authenticated, auth.plan, isTranslator, translationFailureReason]);

  useEffect(() => {
    if (auth.loading || !auth.authenticated || resumedSave.current) return;
    const pending = loadPendingLibrarySave(window.location.pathname);
    if (!pending) return;
    resumedSave.current = true;
    void Promise.resolve().then(async () => {
      setResult({
        transcript: pending.transcript,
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
          if (!body.id) throw new Error("The transcript was saved, but its Library ID was not returned. The bilingual draft was not saved.");
          await putTranslationDraft(body.id, pending.translationDraft);
          setSavedTranslationLanguage(pending.translationDraft.targetLanguage);
        }
        clearPendingLibrarySave();
        setSavedLibraryId(body.id ?? "saved");
        setSaveMessage(pending.translationDraft
          ? "Transcript and edited bilingual draft saved to your Library."
          : body.duplicate ? "Already saved in your Library." : "Saved to your Library.");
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
        const billing = (await response.json().catch(() => null)) as
          | { credits?: { availableMinutes?: number } }
          | null;
        availableCreditMinutes = billing?.credits?.availableMinutes ?? 0;
      }
      if (!active || !canResumePaidSingleWorkflow(auth.plan, availableCreditMinutes)) return;
      resumedPaidWorkflow.current = true;
      resumedSourceUrl.current = pending.sourceUrl ?? null;
      resumedUseCredits.current = auth.plan !== "pro";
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
        setSaveMessage("Payment is confirmed — retrying the video you brought to checkout.");
        formRef.current?.requestSubmit();
      }, 0);
    })();
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [auth.authenticated, auth.loading, auth.plan, auth.planKind, pathname, track]);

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
    const submittedUrl = resumedSourceUrl.current ?? url;
    const useCredits = resumedUseCredits.current;
    resumedSourceUrl.current = null;
    resumedUseCredits.current = false;
    setError("");
    setUpgradeRecovery(null);
    setTechnicalRecovery(null);
    setLimitNotice(null);
    setUpgradeNudgeDismissed(false);
    setResult(null);
    setAnalysis(null);
    setSaveMessage("");
    setSavedLibraryId(null);
    setTranslationStatus("idle");
    setTranslationError("");
    setTranslationFailureReason(null);
    setAvailableCreditMinutes(undefined);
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
      setError("Please paste a valid TikTok, Instagram, or Facebook video URL.");
      trackEvent("resolver_failed", {
        ...baseEvent,
        outcome: "failed",
        failure_reason: "invalid_source",
      });
      return;
    }
    if ((isSubtitle || isTranslator) && parsedUrl.platform !== "tiktok") {
      setStatus("error");
      setError("This page accepts public TikTok video URLs only.");
      trackEvent("resolver_failed", {
        ...baseEvent,
        outcome: "failed",
        failure_reason: "wrong_platform",
      });
      return;
    }

    setStatus("loading");
    const startedAt = performance.now();
    trackEvent("transcript_submit", { ...baseEvent, outcome: "started" });

    try {
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: parsedUrl.url,
          workflowMode: "single",
          useCredits,
          attribution: currentFunnelAttribution(pathname),
        }),
      });
      const body = (await res.json().catch(() => null)) as (TranscriptResult & TranscriptError) | null;
      if (!res.ok) {
        const message =
          body?.error ||
          (res.status === 429
            ? "You've reached the current transcription allowance. Try again after it resets."
            : "Transcription failed. Please try another link.");
        setStatus("error");
        setError(message);
        if (res.status === 429 || body?.stage === "quota") {
          setLimitNotice("quota");
          setUsage((current) =>
            current && !current.pro ? { ...current, remaining: 0 } : current,
          );
        } else if (body?.stage === "duration_gate") {
          setLimitNotice("duration");
        }
        if (["provider_download_failed", "provider_task_failed", "request_timeout", "poll_timeout", "network_error"].includes(body?.reason ?? "")) {
          setTechnicalRecovery(body?.reason ?? "unknown");
        }
        if ((body?.upgradeEligible || body?.creditPackEligible) && body.reason) {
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

      if (!body?.transcript) throw new Error("The transcription service returned an empty result.");
      const data = body;
      const nextAnalysis = analyzeTranscript(data.transcript, data.timestamps);
      setResult(data);
      setSourceUrl(parsedUrl.url);
      setAnalysis(nextAnalysis);
      setStatus("done");
      setUsage((current) =>
        current && !current.pro
          ? {
              ...current,
              usedToday: (current.usedToday ?? 0) + 1,
              remaining: Math.max(0, (current.remaining ?? 0) - 1),
            }
          : current,
      );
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
        evidence_coverage: Object.values(nextAnalysis).filter((item) => item.method === "matched")
          .length / 5,
      });

      const priorHistory = loadHistory();
      trackReturningUse(hasPriorDayHistory(priorHistory));
      const nextHistory = addHistory({
        url: parsedUrl.url,
        transcript: data.transcript,
        language: data.language,
        timestamps: data.timestamps,
      });
      if (showHistory) setHistory(nextHistory);

      if (isTranslator) await translateCurrentResult(data, targetLanguage);
    } catch {
      setStatus("error");
      const message = "Couldn't reach the transcription service. Please try again in a moment.";
      setError(message);
      setTechnicalRecovery("network_error");
      trackEvent("transcription_failed", {
        ...baseEvent,
        outcome: "failed",
        failure_reason: failureCategory(message),
      });
    }
  }

  async function translateCurrentResult(
    data: TranscriptResult,
    requestedLanguage: TranslationLanguage,
  ) {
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
          targetLanguage: requestedLanguage,
          creditJobId: data.creditJobId,
          attribution: currentFunnelAttribution(pathname),
        }),
      });
      responseStatus = translationResponse.status;
      const translationBody = (await translationResponse.json().catch(() => null)) as
        | (TranslationResult & TranscriptError)
        | null;
      if (!translationResponse.ok || !translationBody?.translatedSegments?.length) {
        responseReason = translationBody?.reason ?? (translationResponse.ok ? "empty_translation" : undefined);
        throw new Error(translationBody?.error || "Translation did not return aligned subtitle segments.");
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
      const message = translationCause instanceof TypeError
        ? "Couldn't reach the translation service. Please try again."
        : translationCause instanceof Error
        ? translationCause.message
        : "Translation failed. Please try again.";
      const reason = responseReason ?? (translationCause instanceof TypeError
        ? "network"
        : failureCategory(message, responseStatus));
      setTranslationStatus("error");
      setTranslationError(message);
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

  function continueTranslationWithExistingCredits() {
    if (!sourceUrl || !availableCreditMinutes || availableCreditMinutes <= 0) return;
    const parsedUrl = parseSocialUrl(sourceUrl);
    if (!parsedUrl) return;
    resumedSourceUrl.current = parsedUrl.url;
    resumedUseCredits.current = true;
    trackEvent("credit_translation_continue_click", {
      platform: parsedUrl.platform,
      surface: track,
      workflow_mode: "single",
      failure_reason: translationFailureReason ?? undefined,
    });
    formRef.current?.requestSubmit();
  }

  function continueToUpgrade(plan: "monthly" | "credits_200") {
    const parsedUrl = parseSocialUrl(url);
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
      transcript: item.transcript,
      language: item.language,
      timestamps: item.timestamps,
    });
    setSourceUrl(item.url);
    setAnalysis(analyzeTranscript(item.transcript, item.timestamps));
    setStatus("done");
    setError("");
    setLimitNotice(null);
    setSaveMessage("");
    setSavedLibraryId(null);
    setTranslationResult(null);
    setTranslationStatus("idle");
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
        analysis,
      });
      if (!body.id) throw new Error("The transcript was saved, but its Library ID was not returned. The bilingual draft was not saved.");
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
    setLimitNotice(null);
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

  function handleCopy() {
    if (!result) return;
    navigator.clipboard.writeText(result.transcript).then(() => {
      setCopied(true);
      trackEvent("result_copy", {
        platform: detectPlatform(sourceUrl),
        surface: track,
        workflow_mode: "single",
        result_type: "transcript",
        outcome: "succeeded",
      });
      setTimeout(() => setCopied(false), 2000);
    });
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
    downloadBlob(new Blob([result.transcript], { type: "text/plain;charset=utf-8" }), "transcript.txt");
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
            type:
              format === "srt"
                ? "application/x-subrip;charset=utf-8"
                : "text/vtt;charset=utf-8",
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
  const subtitleExportUnlocked = auth.plan === "pro" || Boolean(result?.creditJobId);

  const transcriptBlock = result ? (
    <TranscriptBody
      transcript={result.transcript}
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

  const analysisBlock = analysis && !isSubtitle && !isTranslator ? (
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
          Video URL
        </label>
        <div
          className={`grid gap-2.5 sm:items-center ${
            isTranslator
              ? "sm:grid-cols-[minmax(0,1fr)_180px_220px]"
              : "sm:grid-cols-[minmax(0,1fr)_220px]"
          }`}
        >
          <input
            id={`${idPrefix}-video-url`}
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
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
            disabled={status === "loading" || translationStatus === "loading"}
            className="inline-flex min-h-12 w-full items-center justify-center whitespace-nowrap rounded-lg border border-irislight/35 bg-iris px-5 text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60"
          >
            {translationStatus === "loading"
              ? "Translating…"
              : status === "loading"
              ? "Transcribing…"
              : isExtractor
                ? "Extract Script — Free"
                : isSubtitle
                  ? "Create Subtitles — Free"
                  : isTranslator
                    ? "Translate TikTok — Free"
                    : "Transcribe Now — Free"}
          </button>
        </div>
      </form>

      {usage && !usage.pro ? (
        <p className="mt-2 text-xs text-muted" role="status">
          {`Free today: ${Math.max(0, usage.remaining ?? 0)} of ${usage.dailyLimit ?? 3} transcriptions left`}
          {" · "}
          <Link
            href="/#pricing"
            onClick={() =>
              trackEvent("upgrade_cta_click", { plan: "credits_200", location: "tool_usage_line" })
            }
            className="text-irislight underline decoration-dotted underline-offset-2"
          >
            Need more? See upgrade options
          </Link>
        </p>
      ) : null}

      {status === "error" && (
        <div className="mt-3" role="alert">
          <p className="text-sm text-red-400">{error}</p>
          {limitNotice ? (
            <div className="mt-3 rounded-xl border border-irislight/35 bg-iris/[0.08] p-4 text-left">
              <p className="text-sm font-semibold text-ink">
                {limitNotice === "quota"
                  ? "You've used all 3 free transcriptions for today"
                  : "Free transcriptions cover videos up to 5 minutes"}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">
                {limitNotice === "quota"
                  ? `Your free allowance resets tomorrow. Keep going with a one-time 200-minute pack — ${PRICE.creditPack} — or Pro at ${PRICE.proMonthly}/month (${PRICE.proAnnual}/year).`
                  : `Longer videos need a paid plan: a one-time 200-minute pack is ${PRICE.creditPack}, or Pro is ${PRICE.proMonthly}/month (${PRICE.proAnnual}/year).`}
              </p>
              <div className="mt-3">
                <Link
                  href="/#pricing"
                  onClick={() =>
                    trackEvent("upgrade_cta_click", { plan: "credits_200", location: "free_limit_notice" })
                  }
                  className="inline-flex min-h-10 items-center justify-center rounded-lg bg-iris px-4 text-sm font-semibold text-white transition hover:bg-irisdeep"
                >
                  See plans and pricing
                </Link>
              </div>
            </div>
          ) : null}
          {upgradeRecovery ? (
            <div className="mt-3 rounded-xl border border-irislight/35 bg-iris/[0.08] p-4 text-left">
              <p className="text-sm font-semibold text-ink">Keep this video and continue after payment</p>
              <p className="mt-1 text-xs leading-5 text-muted">
                This task has not completed and will not use paid minutes. We keep the public video URL
                in this browser tab and retry it only after payment is confirmed. One-time credits cover
                single videos; Pro also includes batch work.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {upgradeRecovery.creditPackEligible ? (
                  <button type="button" onClick={() => continueToUpgrade("credits_200")}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg bg-iris px-4 text-sm font-semibold text-white transition hover:bg-irisdeep">
                    One-time 200 minutes — {PRICE.creditPack}
                  </button>
                ) : null}
                {upgradeRecovery.proEligible ? (
                  <button type="button" onClick={() => continueToUpgrade("monthly")}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-iris/50 px-4 text-sm font-semibold text-irislight transition hover:bg-iris/[0.08]">
                    Pro subscription — {PRICE.proMonthlyPerMo}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
          {technicalRecovery ? (
            <div className="mt-3 rounded-xl border border-line bg-surface p-4 text-left">
              <p className="text-sm font-semibold text-ink">The video was not transcribed</p>
              <p className="mt-1 text-xs leading-5 text-muted">
                You were not charged for this failed attempt. Retry the public link once, or use an audio file if the media host keeps blocking access.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("transcription_recovery_retry", { surface: track, failure_reason: technicalRecovery });
                    formRef.current?.requestSubmit();
                  }}
                  className="inline-flex min-h-10 items-center rounded-lg border border-iris/50 px-4 text-sm font-semibold text-irislight transition hover:bg-iris/[0.08]"
                >
                  Retry this link
                </button>
                <Link
                  href="/tools/mp3-to-text"
                  onClick={() => trackEvent("transcription_recovery_upload_click", { surface: track, failure_reason: technicalRecovery })}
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
        <div id="transcript-result" className="mt-4 rounded-2xl border border-line bg-surface/95 p-4 text-left shadow-[0_24px_80px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:p-6">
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
                  <Link href="/library" className="rounded-lg border border-iris/50 px-3.5 py-2 text-xs font-semibold text-irislight">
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
            {saveMessage ? <p className="mt-2 text-xs text-muted" role="status">{saveMessage}</p> : null}
          </div>

          {!subtitleExportUnlocked && !upgradeNudgeDismissed ? (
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
              Source type: AI transcription of the public video audio. Review names, music-heavy
              sections, and overlapping speech before publishing.
            </p>
          ) : null}

          {isTranslator ? (
            <p className="mb-3 rounded-lg border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2 text-xs leading-5 text-muted">
              Source type: AI transcription plus machine translation. Text shown inside the video
              frames is not translated. Review slang, names, claims, and calls to action.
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

          {!isTranslator && result.telemetry?.platform === "tiktok" && result.timestamps?.length ? (
            <section className="mt-5 rounded-xl border border-iris/30 bg-iris/[0.06] p-4" aria-label="Continue to translation">
              <h2 className="text-sm font-semibold text-ink">Continue with the same transcript</h2>
              <p className="mt-1 text-xs leading-5 text-muted">
                Translate these timed words without transcribing the video again. Review both
                languages before copying or exporting subtitles. Free translation: one video per day.
              </p>
              {translationStatus !== "done" ? (
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <label className="min-w-40 text-xs font-medium text-muted">
                    Translate to
                    <select value={targetLanguage} onChange={(event) => setTargetLanguage(event.target.value as TranslationLanguage)}
                      className="mt-1 block min-h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-body">
                      {TRANSLATION_LANGUAGES.map((language) => <option key={language} value={language}>{language}</option>)}
                    </select>
                  </label>
                  <button type="button" disabled={translationStatus === "loading"}
                    onClick={() => void translateCurrentResult(result, targetLanguage)}
                    className="min-h-10 rounded-lg bg-iris px-4 text-sm font-semibold text-white disabled:opacity-60">
                    {translationStatus === "loading" ? "Translating…" : "Translate this result"}
                  </button>
                </div>
              ) : null}
            </section>
          ) : null}

          {translationStatus === "loading" ? (
            <div className="mt-4 rounded-xl border border-iris/25 bg-iris/[0.06] p-4 text-sm text-muted" role="status">
              Translating each timed segment to {targetLanguage}…
            </div>
          ) : null}
          {translationStatus === "error" ? (
            <div className="mt-4" role="alert">
              <p className="text-sm text-red-400">{translationError}</p>
              {isTranslator && result.timestamps?.length &&
              translationFailureReason !== "timestamps_unavailable" &&
              translationFailureReason !== "invalid_segments" &&
              translationFailureReason !== "invalid_target_language" &&
              translationFailureReason !== "translation_size_limit" &&
              translationFailureReason !== "daily_limit" &&
              translationFailureReason !== "credit_translation_used" ? (
                <button type="button" onClick={() => void translateCurrentResult(result, targetLanguage)}
                  className="mt-3 min-h-10 rounded-lg border border-iris/50 px-4 text-sm font-semibold text-irislight hover:bg-iris/[0.08]">
                  Retry translation without transcribing again
                </button>
              ) : null}
              {isTranslator && auth.plan !== "pro" && !result?.creditJobId && sourceUrl &&
              (translationFailureReason === "daily_limit" || translationFailureReason === "translation_size_limit") ? (
                <div className="mt-3 rounded-xl border border-irislight/35 bg-iris/[0.08] p-4">
                  <p className="text-sm font-semibold text-ink">Translate more videos after the free limit</p>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    The one-time 200-minute pack includes one translation for each credit-funded transcript.
                    Pro is for recurring work. Existing minutes can be used now; after a new purchase is
                    confirmed, we will reopen this video. A paid-minute transcription is needed before translation.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {auth.authenticated && availableCreditMinutes === undefined ? (
                      <span className="text-xs text-muted">Checking your minute balance…</span>
                    ) : availableCreditMinutes !== null && (availableCreditMinutes ?? 0) > 0 ? (
                      <button type="button" onClick={continueTranslationWithExistingCredits}
                        className="min-h-10 rounded-lg bg-iris px-4 text-sm font-semibold text-white hover:bg-irisdeep">
                        Use my minute credits
                      </button>
                    ) : !auth.authenticated || availableCreditMinutes === 0 ? (
                      <button type="button" onClick={() => continueTranslationToUpgrade("credits_200")}
                        className="min-h-10 rounded-lg bg-iris px-4 text-sm font-semibold text-white hover:bg-irisdeep">
                        One-time 200 minutes — {PRICE.creditPack}
                      </button>
                    ) : (
                      <Link href="/account" className="text-xs font-semibold text-irislight underline">
                        Check your balance before buying more minutes
                      </Link>
                    )}
                    <button type="button" onClick={() => continueTranslationToUpgrade("monthly")}
                      className="min-h-10 rounded-lg border border-iris/50 px-4 text-sm font-semibold text-irislight hover:bg-iris/[0.08]">
                      Pro subscription — {PRICE.proMonthlyPerMo}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          {translationResult ? (
            <div className="mt-4">
              <TranslationPanel
                key={`${sourceUrl}:${translationResult.targetLanguage}`}
                initialSegments={translationResult.translatedSegments}
                targetLanguage={translationResult.targetLanguage}
                initiallySaved={savedTranslationLanguage === translationResult.targetLanguage}
                onSave={auth.authenticated
                  ? (segments) => handleSaveTranslation({
                      targetLanguage: translationResult.targetLanguage,
                      segments,
                    })
                  : undefined}
                signInHref={auth.authenticated
                  ? undefined
                  : `/api/auth/login?returnTo=${encodeURIComponent(`${pathname}#transcript-result`)}`}
                onSignInSave={auth.authenticated
                  ? undefined
                  : (segments) => rememberSaveBeforeSignIn({
                      targetLanguage: translationResult.targetLanguage,
                      segments,
                    })}
                analyticsProps={{
                  platform: "tiktok",
                  provider: translationResult.provider,
                  surface: track,
                  workflow_mode: "single",
                }}
              />
            </div>
          ) : null}

          {!isTranslator ? <ResearchPack key={sourceUrl + result.transcript} sources={[{ url: sourceUrl, status: "done", transcript: result.transcript, timestamps: result.timestamps, analysis }]} surface="single" /> : null}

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
            <Link href="/library" className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted">
              Open Library
            </Link>
            <Link href="/batch" className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted">
              Compare up to 10 videos
            </Link>
            <button type="button" onClick={startNextTranscript} className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted">
              Transcribe another
            </button>
          </div>
          <p className="mt-4 border-t border-linesub pt-3 text-[11px] text-muted">
            {RESULT_DISCLAIMER}
          </p>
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
