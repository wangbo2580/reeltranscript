"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { ScriptAnalysis } from "@/lib/script-analysis";
import type { Segment } from "@/server/srt";
import { ScriptAnalysisPanel } from "@/components/results/ScriptAnalysisPanel";
import { TranscriptBody, type TranscriptViewMode } from "@/components/results/TranscriptBody";
import { useAuth } from "@/lib/useAuth";

type LibraryItem = {
  id: string;
  sourceUrl: string;
  platform: string;
  title: string | null;
  transcript: string;
  language: string | null;
  timestamps: Segment[];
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
  const [savingMetadata, setSavingMetadata] = useState(false);
  const [viewMode, setViewMode] = useState<TranscriptViewMode>("plain");
  const [highlight, setHighlight] = useState<number | null>(null);

  function seekTo(segmentIndex: number) {
    setViewMode("timestamped");
    setHighlight(segmentIndex);
    requestAnimationFrame(() => {
      document
        .getElementById(`lib-seg-${segmentIndex}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  const load = useCallback(async (search = "") => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/library${search ? `?q=${encodeURIComponent(search)}` : ""}`, {
        credentials: "include",
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "Could not load your library.");
      }
      const body = (await response.json()) as { items: LibraryItem[] };
      setItems(body.items);
      setSelected((current) =>
        current ? body.items.find((item) => item.id === current.id) ?? null : null,
      );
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
    const response = await fetch(`/api/library/${item.id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (!response.ok) {
      setError("Could not delete this transcript.");
      return;
    }
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    if (selected?.id === item.id) setSelected(null);
  }

  function selectItem(item: LibraryItem) {
    setSelected(item);
    setDraftTitle(item.title ?? "");
    setDraftTags(item.tags.join(", "));
    setViewMode("plain");
    setHighlight(null);
  }

  async function saveMetadata(item: LibraryItem) {
    setSavingMetadata(true);
    setError("");
    const tags = draftTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 10);
    try {
      const response = await fetch(`/api/library/${item.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: draftTitle, tags }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "Could not update this transcript.");
      }
      const updated = { ...item, title: draftTitle.trim() || null, tags };
      setSelected(updated);
      setItems((current) => current.map((entry) => (entry.id === item.id ? updated : entry)));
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
            void load(query.trim());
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
          <span>{items.length} saved</span>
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
                highlightIndex={highlight}
              />
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveMetadata(selected);
              }}
              className="mt-5 grid gap-3 rounded-xl border border-linesub bg-canvas/40 p-4 sm:grid-cols-2"
            >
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
                  {savingMetadata ? "Saving…" : "Save title and tags"}
                </button>
              </div>
            </form>
            {selected.analysis ? (
              <ScriptAnalysisPanel analysis={selected.analysis} onSeek={seekTo} />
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
