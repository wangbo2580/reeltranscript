"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { analyzeTranscript, type ScriptAnalysis } from "@/lib/script-analysis";
import { ScriptAnalysisPanel } from "@/components/results/ScriptAnalysisPanel";
import { TranscriptBody, type TranscriptViewMode } from "@/components/results/TranscriptBody";
import { TranslationPanel } from "@/components/results/TranslationPanel";
import { useAuth } from "@/lib/useAuth";
import { trackEvent, trackEventOncePerSession } from "@/lib/analytics";
import type { TranslatedSegment, TranslationLanguage } from "@/lib/translation";

type LibraryTranslationDraft = {
  targetLanguage: TranslationLanguage;
  segments?: TranslatedSegment[];
  updatedAt: string;
};

type LibraryItem = {
  id: string;
  sourceUrl: string;
  platform: string;
  title: string | null;
  transcript: string;
  creditJobId?: string | null;
  originalTranscript?: string;
  originalTimestamps?: Array<{ start: number; end: number; text: string }>;
  language: string | null;
  timestamps: Array<{ start: number; end: number; text: string }>;
  analysis: ScriptAnalysis | null;
  tags: string[];
  translationDrafts: LibraryTranslationDraft[];
  createdAt: string;
};

function downloadTranscript(item: LibraryItem) {
  const href = URL.createObjectURL(new Blob([item.transcript], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = `${item.title?.trim() || "transcript"}.txt`;
  anchor.click();
  URL.revokeObjectURL(href);
}

export function LibraryClient() {
  const auth = useAuth();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<LibraryItem | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftTags, setDraftTags] = useState("");
  const [draftTranscript, setDraftTranscript] = useState("");
  const [savingMetadata, setSavingMetadata] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [viewMode, setViewMode] = useState<TranscriptViewMode>("plain");
  const [highlightedSegment, setHighlightedSegment] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [draftsLoading, setDraftsLoading] = useState(false);
  const [draftsError, setDraftsError] = useState("");
  const draftRequest = useRef(0);

  const load = useCallback(async (search = "", requestedPage = 1, append = false) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(requestedPage) });
      if (search) params.set("q", search);
      const response = await fetch(`/api/library?${params.toString()}`, {
        credentials: "include",
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "Could not load your library.");
      }
      const body = (await response.json()) as {
        items: LibraryItem[];
        total: number;
        page: number;
        hasMore: boolean;
      };
      setItems((current) => (append ? [...current, ...body.items] : body.items));
      if (!append) {
        draftRequest.current += 1;
        setSelected(null);
        setShareUrl(null);
        setShareCopied(false);
        setDraftsLoading(false);
      }
      setTotal(body.total);
      setPage(body.page);
      setHasMore(body.hasMore);
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      if (body.items.some((item) => new Date(item.createdAt).getTime() < startOfToday.getTime())) {
        trackEventOncePerSession("library_return_cross_day", {
          surface: "library",
          workflow_mode: "single",
          outcome: "viewed",
        });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your library.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!auth.authenticated) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [auth.authenticated, load]);

  async function deleteItem(item: LibraryItem) {
    if (!window.confirm("Delete this saved transcript? This cannot be undone.")) return;
    const response = await fetch(`/api/library/${item.id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (!response.ok) {
      setError("Could not delete this transcript.");
      return;
    }
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    setTotal((current) => Math.max(0, current - 1));
    if (selected?.id === item.id) {
      draftRequest.current += 1;
      setSelected(null);
      setShareUrl(null);
      setShareCopied(false);
    }
  }

  async function updateTranslationDraft(
    item: LibraryItem,
    draft: LibraryTranslationDraft,
    segments: TranslatedSegment[],
  ) {
    const response = await fetch(`/api/library/${item.id}/translation`, {
      method: "PUT",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ targetLanguage: draft.targetLanguage, segments }),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error || "Could not save your bilingual draft.");
    }
    const updatedDraft = { ...draft, segments, updatedAt: new Date().toISOString() };
    const update = (current: LibraryItem) => ({
      ...current,
      translationDrafts: current.translationDrafts.map((entry) =>
        entry.targetLanguage === draft.targetLanguage ? updatedDraft : entry,
      ),
    });
    setSelected((current) => (current?.id === item.id ? update(current) : current));
    setItems((current) => current.map((entry) => (entry.id === item.id ? update(entry) : entry)));
  }

  async function deleteTranslationDraft(item: LibraryItem, draft: LibraryTranslationDraft) {
    if (
      !window.confirm(
        `Delete the ${draft.targetLanguage} bilingual draft? The source transcript will remain.`,
      )
    )
      return;
    const response = await fetch(
      `/api/library/${item.id}/translation?targetLanguage=${encodeURIComponent(draft.targetLanguage)}`,
      { method: "DELETE", credentials: "include" },
    );
    if (!response.ok) {
      setError("Could not delete this bilingual draft.");
      return;
    }
    const update = (current: LibraryItem) => ({
      ...current,
      translationDrafts: current.translationDrafts.filter(
        (entry) => entry.targetLanguage !== draft.targetLanguage,
      ),
    });
    setSelected((current) => (current?.id === item.id ? update(current) : current));
    setItems((current) => current.map((entry) => (entry.id === item.id ? update(entry) : entry)));
  }

  function selectItem(item: LibraryItem) {
    const requestId = ++draftRequest.current;
    setSelected(item);
    setDraftsError("");
    setDraftsLoading(item.translationDrafts.length > 0);
    setViewMode("plain");
    setHighlightedSegment(null);
    setShareUrl(null);
    setShareCopied(false);
    setShareBusy(false);
    setDraftTitle(item.title ?? "");
    setDraftTags(item.tags.join(", "));
    setDraftTranscript(item.transcript);
    if (item.translationDrafts.length > 0) {
      void (async () => {
        try {
          const response = await fetch(`/api/library/${item.id}/translation`, { credentials: "include" });
          if (!response.ok) throw new Error("Could not load saved bilingual drafts.");
          const body = (await response.json()) as { drafts: LibraryTranslationDraft[] };
          if (requestId === draftRequest.current) {
            setSelected((current) =>
              current?.id === item.id ? { ...current, translationDrafts: body.drafts } : current,
            );
          }
        } catch (cause) {
          if (requestId === draftRequest.current) {
            setDraftsError(cause instanceof Error ? cause.message : "Could not load saved bilingual drafts.");
          }
        } finally {
          if (requestId === draftRequest.current) setDraftsLoading(false);
        }
      })();
    }
    trackEvent("analysis_viewed", {
      platform: item.platform,
      surface: "library",
      workflow_mode: "single",
      outcome: "viewed",
    });
  }

  function showEvidence(segmentIndex: number) {
    setViewMode("timestamped");
    setHighlightedSegment(segmentIndex);
    window.requestAnimationFrame(() => {
      document.getElementById(`lib-seg-${segmentIndex}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });
  }

  function copySelected(item: LibraryItem) {
    navigator.clipboard.writeText(item.transcript).then(() => {
      setCopied(true);
      trackEvent("result_copy", {
        platform: item.platform,
        surface: "library",
        workflow_mode: "single",
        result_type: "saved_transcript",
        outcome: "succeeded",
      });
      window.setTimeout(() => setCopied(false), 1_500);
    });
  }

  function downloadSelected(item: LibraryItem) {
    downloadTranscript(item);
    trackEvent("result_download", {
      platform: item.platform,
      surface: "library",
      workflow_mode: "single",
      format: "txt",
      result_type: "saved_transcript",
      outcome: "succeeded",
    });
  }

  async function enableShare(item: LibraryItem) {
    if (!window.confirm(
      "Create a read-only link? Anyone with it can see the title, source URL, language, transcript, timestamps and future edits. Turn sharing off or delete the item to stop access. Copies already made will remain."
    )) return;
    setShareBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/library/${item.id}/share`, {
        method: "POST",
        credentials: "include",
      });
      const body = (await response.json().catch(() => null)) as { shareUrl?: string; error?: string } | null;
      if (!response.ok || !body?.shareUrl) {
        throw new Error(body?.error || "Could not create a share link.");
      }
      setShareUrl(body.shareUrl);
      setShareCopied(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create a share link.");
    } finally {
      setShareBusy(false);
    }
  }

  async function disableShare(item: LibraryItem) {
    setShareBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/library/${item.id}/share`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Could not turn off sharing.");
      setShareUrl(null);
      setShareCopied(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not turn off sharing.");
    } finally {
      setShareBusy(false);
    }
  }

  function copyShareLink() {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1_500);
    });
  }

  async function saveMetadata(item: LibraryItem) {
    setSavingMetadata(true);
    setError("");
    const tags = draftTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 10);
    const transcript = draftTranscript.trim();
    const transcriptChanged = transcript !== items.find((x) => x.id === item.id)?.transcript;
    const restored = transcript === item.originalTranscript;
    const lines = transcript.split("\n");
    const timestamps = restored
      ? (item.originalTimestamps ?? [])
      : transcript === item.transcript
        ? item.timestamps
        : lines.length === item.timestamps.length && lines.every((l) => l.trim())
          ? item.timestamps.map((t, i) => ({ ...t, text: lines[i] }))
          : [];
    const analysis = transcriptChanged ? analyzeTranscript(transcript, timestamps) : item.analysis;
    try {
      const response = await fetch(`/api/library/${item.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: draftTitle,
          tags,
          ...(transcriptChanged ? { transcript, analysis, timestamps } : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "Could not update this transcript.");
      }
      const updated = {
        ...item,
        title: draftTitle.trim() || null,
        tags,
        transcript,
        analysis,
        timestamps,
      };
      setSelected(updated);
      setItems((current) => current.map((entry) => (entry.id === item.id ? updated : entry)));
      trackEvent("library_update", {
        platform: item.platform,
        surface: "library",
        workflow_mode: "single",
        transcript_corrected: transcriptChanged,
        outcome: "succeeded",
      });
      if (transcriptChanged) {
        trackEvent("research_correction", {
          platform: item.platform,
          surface: "library",
          workflow_mode: "single",
          field: "transcript",
          outcome: "edited",
        });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this transcript.");
    } finally {
      setSavingMetadata(false);
    }
  }

  if (auth.loading) return <p className="text-sm text-muted">Loading your account…</p>;

  if (!auth.authenticated) {
    return (
      <div className="rounded-xl border border-line bg-surface p-8 text-center">
        <h2 className="text-xl font-bold text-ink">Sign in to build your script library</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted">
          Transcription uses cloud processing. You choose which results to save to your Library.
        </p>
        <Link
          href="/api/auth/login"
          prefetch={false}
          className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-iris px-5 text-sm font-semibold text-white"
        >
          Sign in with Google
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <aside className="rounded-xl border border-line bg-surface p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void load(query.trim(), 1);
          }}
          className="flex gap-2"
        >
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search text, tags, or URLs"
            aria-label="Search library"
            className="min-h-10 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 text-sm text-body outline-none focus:border-iris"
          />
          <button className="rounded-lg bg-iris px-3 text-sm font-semibold text-white" type="submit">
            Search
          </button>
        </form>
        {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}
        <div className="mt-4 flex items-center justify-between text-xs text-muted">
          <span>
            {items.length} of {total} saved
          </span>
          {loading ? <span>Refreshing…</span> : null}
        </div>
        <ul className="mt-2 divide-y divide-linesub">
          {items.map((item) => (
            <li key={item.id} className="py-2.5">
              <button type="button" onClick={() => selectItem(item)} className="w-full text-left">
                <span className="block truncate text-sm font-medium text-body">
                  {item.title || item.transcript.slice(0, 72)}
                </span>
                <span className="mt-1 block text-[11px] text-faint">
                  {item.platform} · {new Date(item.createdAt).toLocaleDateString()}
                  {item.translationDrafts.length
                    ? ` · ${item.translationDrafts.length} bilingual draft${item.translationDrafts.length === 1 ? "" : "s"}`
                    : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {hasMore ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => void load(query.trim(), page + 1, true)}
            className="mt-4 min-h-10 w-full rounded-lg border border-line text-sm font-semibold text-muted hover:border-iris hover:text-body disabled:opacity-50"
          >
            {loading ? "Loading…" : "Load more"}
          </button>
        ) : null}
        {!loading && items.length === 0 ? (
          <div className="mt-6 text-center">
            <p className="text-sm leading-6 text-muted">
              No saved transcripts yet. Finish one transcript, then choose Save to Library.
            </p>
            <Link
              href="/#top"
              className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-iris/50 px-3.5 text-xs font-semibold text-irislight"
            >
              Create the first saved transcript
            </Link>
          </div>
        ) : null}
      </aside>

      <section className="min-h-[420px] rounded-xl border border-line bg-surface p-5 sm:p-6">
        {selected ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.08em] text-irislight">
                  {selected.platform} transcript
                </div>
                <a
                  href={selected.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 block max-w-xl truncate text-sm text-muted underline decoration-linesub underline-offset-4"
                >
                  {selected.sourceUrl}
                </a>
              </div>
              <button
                type="button"
                onClick={() => void deleteItem(selected)}
                className="rounded-lg border border-red-400/30 px-3 py-1.5 text-xs font-medium text-red-300"
              >
                Delete
              </button>
            </div>
            <div className="mt-5">
              <div className="mb-4 flex flex-wrap gap-2 rounded-xl border border-iris/30 bg-iris/[0.06] p-3">
                <button
                  type="button"
                  onClick={() => copySelected(selected)}
                  className="rounded-lg bg-iris px-3.5 py-2 text-xs font-semibold text-white"
                >
                  {copied ? "Copied ✓" : "Copy transcript"}
                </button>
                <button
                  type="button"
                  onClick={() => downloadSelected(selected)}
                  className="rounded-lg border border-iris/50 px-3.5 py-2 text-xs font-semibold text-irislight"
                >
                  Download .txt again
                </button>
                <Link
                  href="/#top"
                  className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted"
                >
                  Start another transcript
                </Link>
                <Link
                  href="/batch"
                  className="rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-muted"
                >
                  Compare 2+ videos
                </Link>
                {shareUrl ? (
                  <button
                    type="button"
                    onClick={() => void disableShare(selected)}
                    disabled={shareBusy}
                    className="rounded-lg border border-red-400/30 px-3.5 py-2 text-xs font-medium text-red-300 disabled:opacity-60"
                  >
                    Turn off sharing
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void enableShare(selected)}
                    disabled={shareBusy}
                    className="rounded-lg border border-iris/50 px-3.5 py-2 text-xs font-semibold text-irislight disabled:opacity-60"
                  >
                    {shareBusy ? "Working…" : "Share read-only link"}
                  </button>
                )}
              </div>
              {shareUrl ? (
                <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-linesub bg-canvas/40 p-3">
                  <input
                    readOnly
                    value={shareUrl}
                    aria-label="Read-only share link"
                    onFocus={(event) => event.currentTarget.select()}
                    className="min-h-10 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 text-xs text-body"
                  />
                  <button
                    type="button"
                    onClick={copyShareLink}
                    className="rounded-lg bg-iris px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    {shareCopied ? "Copied ✓" : "Copy link"}
                  </button>
                </div>
              ) : null}
              <TranscriptBody
                key={selected.id}
                originalTranscript={selected.originalTranscript}
                originalSegments={selected.originalTimestamps}
                creditJobId={selected.creditJobId}
                onRevision={(transcript, timestamps) => {
                  setDraftTranscript(transcript);
                  setSelected({
                    ...selected,
                    transcript,
                    timestamps,
                    analysis: analyzeTranscript(transcript, timestamps),
                  });
                }}
                transcript={selected.transcript}
                segments={selected.timestamps}
                idPrefix="lib"
                mode={viewMode}
                onModeChange={setViewMode}
                highlightIndex={highlightedSegment}
                analyticsProps={{
                  platform: selected.platform,
                  surface: "library",
                  workflow_mode: "single",
                }}
              />
              {selected.translationDrafts.length ? (
                <div className="mt-5 space-y-5" aria-label="Saved bilingual drafts">
                  {draftsLoading ? (
                    <p className="text-xs text-muted" role="status">
                      Loading bilingual drafts…
                    </p>
                  ) : null}
                  {draftsError ? (
                    <p className="text-xs text-red-400" role="alert">
                      {draftsError}
                    </p>
                  ) : null}
                  {selected.translationDrafts.map((draft) => (
                    <div key={`${selected.id}:${draft.targetLanguage}`}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-muted">
                          Saved {draft.targetLanguage} draft · updated{" "}
                          {new Date(draft.updatedAt).toLocaleDateString()}
                        </p>
                        <button
                          type="button"
                          disabled={draftsLoading || !draft.segments}
                          onClick={() => void deleteTranslationDraft(selected, draft)}
                          className="rounded-lg border border-red-400/30 px-3 py-1.5 text-xs font-medium text-red-300 disabled:opacity-50"
                        >
                          Delete this draft
                        </button>
                      </div>
                      {draft.segments ? (
                        <TranslationPanel
                          initialSegments={draft.segments}
                          targetLanguage={draft.targetLanguage}
                          initiallySaved
                          onSave={(segments) => updateTranslationDraft(selected, draft, segments)}
                          analyticsProps={{
                            platform: selected.platform,
                            provider: "unknown",
                            surface: "library",
                            workflow_mode: "single",
                          }}
                        />
                      ) : null}
                    </div>
                  ))}
                  <p className="text-xs leading-5 text-muted">
                    These are independent edited snapshots. Changing the source transcript below does not
                    rewrite a saved bilingual draft.
                  </p>
                </div>
              ) : null}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveMetadata(selected);
              }}
              className="mt-5 grid gap-3 rounded-xl border border-linesub bg-canvas/40 p-4 sm:grid-cols-2"
            >
              <label className="text-xs font-medium text-muted sm:col-span-2">
                Correct transcript
                <textarea
                  value={draftTranscript}
                  onChange={(event) => setDraftTranscript(event.target.value)}
                  rows={8}
                  maxLength={100_000}
                  className="mt-1.5 w-full resize-y rounded-lg border border-line bg-canvas px-3 py-2 text-sm leading-6 text-body outline-none focus:border-iris"
                />
                <span className="mt-1 block text-[11px] leading-5 text-faint">
                  Keep one line per timing segment. Save changes to update the Library.
                  <button
                    type="button"
                    className="ml-2 min-h-11 text-irislight"
                    onClick={() => setDraftTranscript(selected.originalTranscript ?? selected.transcript)}
                  >
                    Restore original text
                  </button>
                </span>
              </label>
              <label className="text-xs font-medium text-muted">
                Research title
                <input
                  value={draftTitle}
                  onChange={(event) => setDraftTitle(event.target.value)}
                  maxLength={160}
                  placeholder="e.g. Competitor hook example"
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-body outline-none focus:border-iris"
                />
              </label>
              <label className="text-xs font-medium text-muted">
                Tags (comma separated)
                <input
                  value={draftTags}
                  onChange={(event) => setDraftTags(event.target.value)}
                  placeholder="skincare, hook, proof"
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-body outline-none focus:border-iris"
                />
              </label>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingMetadata}
                  className="rounded-lg border border-iris/50 bg-iris/[0.08] px-3.5 py-2 text-xs font-semibold text-irislight disabled:opacity-60"
                >
                  {savingMetadata ? "Saving…" : "Save research changes"}
                </button>
              </div>
            </form>
            {selected.analysis ? (
              <ScriptAnalysisPanel analysis={selected.analysis} onSeek={showEvidence} />
            ) : null}
          </>
        ) : (
          <div className="flex min-h-[360px] items-center justify-center text-center">
            <div>
              <h2 className="text-xl font-bold text-ink">Your saved research lives here</h2>
              <p className="mt-2 text-sm text-muted">
                Choose a transcript to review, correct, copy, or export it again.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link href="/#top" className="rounded-lg bg-iris px-4 py-2 text-xs font-semibold text-white">
                  Start another transcript
                </Link>
                <Link
                  href="/batch"
                  className="rounded-lg border border-line px-4 py-2 text-xs font-medium text-muted"
                >
                  Compare 2+ videos
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
