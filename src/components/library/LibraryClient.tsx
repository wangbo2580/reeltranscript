"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { analyzeTranscript, type ScriptAnalysis } from "@/lib/script-analysis";
import { ScriptAnalysisPanel } from "@/components/results/ScriptAnalysisPanel";
import { TranscriptBody, type TranscriptViewMode } from "@/components/results/TranscriptBody";
import { useAuth } from "@/lib/useAuth";
import { trackEvent } from "@/lib/analytics";

type LibraryItem = {
  id: string;
  sourceUrl: string;
  platform: string;
  title: string | null;
  transcript: string;
  language: string | null;
  timestamps: Array<{ start: number; end: number; text: string }>;
  analysis: ScriptAnalysis | null;
  tags: string[];
  createdAt: string;
};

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
        setSelected((current) =>
          current ? body.items.find((item) => item.id === current.id) ?? null : null,
        );
      }
      setTotal(body.total);
      setPage(body.page);
      setHasMore(body.hasMore);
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
    if (selected?.id === item.id) setSelected(null);
  }

  function selectItem(item: LibraryItem) {
    setSelected(item);
    setViewMode("plain");
    setHighlightedSegment(null);
    setDraftTitle(item.title ?? "");
    setDraftTags(item.tags.join(", "));
    setDraftTranscript(item.transcript);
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

  async function saveMetadata(item: LibraryItem) {
    setSavingMetadata(true);
    setError("");
    const tags = draftTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 10);
    const transcript = draftTranscript.trim();
    const transcriptChanged = transcript !== item.transcript;
    const analysis = transcriptChanged ? analyzeTranscript(transcript) : item.analysis;
    try {
      const response = await fetch(`/api/library/${item.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: draftTitle,
          tags,
          ...(transcriptChanged ? { transcript, analysis } : {}),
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
        timestamps: transcriptChanged ? [] : item.timestamps,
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
          Guest transcripts stay on your device. Saving to the cloud is always explicit.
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
          <span>{items.length} of {total} saved</span>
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
          <p className="mt-6 text-center text-sm leading-6 text-muted">
            No saved transcripts yet. Run a transcript and choose Save to Library.
          </p>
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
              <TranscriptBody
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
                  Editing the transcript clears old timestamp links and regenerates the structure draft so evidence is never shown against stale text.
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
              <p className="mt-2 text-sm text-muted">Choose a transcript to review its text and structure.</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
