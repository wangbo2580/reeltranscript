"use client";
import { useEffect, useState } from "react";
import { blankShot, outline, prepareScript, DAY, download, type Reference, type Shot } from "@/lib/studio";
import { trackEvent } from "@/lib/analytics";

const key = "rt-shoot-1";
const initial = () => ({
  topic: "",
  raw: "",
  hooks: ["", ""],
  chosen: 0,
  shots: outline(""),
  notes: "",
  refs: [] as Reference[],
});
type Draft = ReturnType<typeof initial>;
const box =
  "mt-1 block w-full min-w-0 rounded-lg border border-line bg-canvas p-3 text-base text-ink focus:border-iris";
const btn =
  "min-h-11 rounded-lg border border-line px-3 text-sm text-body hover:border-iris disabled:opacity-45";
const card = "space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-6";
export function Studio() {
  const [d, set] = useState(initial);
  const [keep, persist] = useState(false);
  const [ready, confirm] = useState(false);
  const [incoming, offer] = useState<Reference[]>([]);
  const [message, say] = useState("");
  const [started, start] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(key) || "null");
        if (saved?.at > Date.now() - DAY && Array.isArray(saved.d?.shots) && Array.isArray(saved.d?.hooks)) {
          set(saved.d);
          persist(true);
          start(true);
        } else localStorage.removeItem(key);
        const handoff = JSON.parse(sessionStorage.getItem("rt-studio-in") || "null");
        if (handoff?.at > Date.now() - DAY && Array.isArray(handoff.refs)) offer(handoff.refs);
        else sessionStorage.removeItem("rt-studio-in");
      } catch {
        say("Device storage is unavailable. Download your work before leaving.");
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!keep) return;
    try {
      localStorage.setItem(key, JSON.stringify({ at: Date.now(), d }));
    } catch {
      window.alert("Could not save this draft. Download it before leaving.");
    }
  }, [d, keep]);
  useEffect(() => {
    if (keep || !started) return;
    function leave(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [keep, started]);
  function patch(changes: Partial<Draft>) {
    set({ ...d, ...changes });
    confirm(false);
    say("");
  }
  function shot(i: number, v: Partial<Shot>) {
    patch({ shots: d.shots.map((s, k) => (k === i ? { ...s, ...v } : s)) });
  }
  function move(i: number, delta: number) {
    const shots = [...d.shots];
    shots.splice(i + delta, 0, ...shots.splice(i, 1));
    patch({ shots });
  }
  function drop() {
    try {
      sessionStorage.removeItem("rt-studio-in");
    } catch {}
    offer([]);
  }
  function clearLocal() {
    try {
      localStorage.removeItem(key);
    } catch {
      say("Please clear this site’s storage in your browser.");
    }
    persist(false);
  }
  const hook = d.hooks[d.chosen];
  const { spoken, seconds } = prepareScript(hook, d.shots);
  const brief = [
    "# " + d.topic,
    "Opening · 3s\n" + hook,
    ...d.shots.map(
      (s, i) => `## Shot ${i + 1} · ${s.seconds}s\n${s.line}\nVisual — ${s.visual}\nOn screen — ${s.overlay}`,
    ),
    "## Internal notes and unverified claims",
    d.notes,
    "## References",
    ...d.refs.map((r) => `${r.url} · v${r.revision}\n${r.text}\n${r.note || ""}`),
  ].join("\n\n");
  function save(format: "txt" | "md") {
    download("shooting-script." + format, format === "txt" ? spoken : brief);
    trackEvent("script_export", { format });
    say("Download requested.");
  }
  return (
    <div className="mt-7 space-y-5 text-sm text-body">
      {incoming.length > 0 && (
        <div className={card}>
          <p>Use {incoming.length} selected excerpts as private notes? They won’t enter your spoken lines.</p>
          <button
            className={btn}
            onClick={() => {
              patch({ refs: incoming });
              drop();
            }}
          >
            Use these references
          </button>{" "}
          <button className={btn} onClick={drop}>
            Dismiss
          </button>
        </div>
      )}
      <div className={card}>
        <label className="block">
          Topic
          <input
            className={box}
            value={d.topic}
            onChange={(e) => patch({ topic: e.target.value })}
            placeholder="How to fit a drawer divider"
          />
        </label>
        <label className="block">
          Your own voiceover (optional)
          <textarea
            rows={3}
            className={box}
            value={d.raw}
            onChange={(e) => patch({ raw: e.target.value })}
            placeholder="Start each shot on a new line."
          />
        </label>
        <button
          className="min-h-[50px] rounded-lg bg-iris px-5 font-semibold text-white disabled:opacity-50"
          disabled={!d.topic.trim() && !d.raw.trim()}
          onClick={() => {
            if (started && !window.confirm("Replace the current shots with a fresh outline?")) return;
            patch({ shots: outline(d.raw) });
            start(true);
            trackEvent("script_started", { surface: "create" });
          }}
        >
          {started ? "Rebuild outline" : "Start my script"}
        </button>
        {d.refs.map((r, i) => (
          <blockquote key={i} className="break-words border-l-2 border-iris pl-3">
            <p>{r.text}</p>
            <p className="text-muted">
              {r.url} · v{r.revision} {r.note}
            </p>
            <button className={btn} onClick={() => patch({ refs: d.refs.filter((_, j) => j !== i) })}>
              Remove excerpt
            </button>
          </blockquote>
        ))}
        <label className="block">
          Unverified claims and private notes · excluded from TXT
          <textarea className={box} value={d.notes} onChange={(e) => patch({ notes: e.target.value })} />
        </label>
      </div>
      {started && (
        <>
          <section className={card}>
            <h2 className="text-xl font-bold text-ink">Choose an opening · 3 seconds</h2>
            {d.hooks.map((text, i) => (
              <div className="flex items-center gap-3" key={i}>
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name="hook"
                    checked={d.chosen === i}
                    onChange={() => patch({ chosen: i })}
                  />
                  {i ? "B" : "A"}
                </label>
                <input
                  aria-label={i ? "Opening B" : "Opening A"}
                  className={box}
                  value={text}
                  placeholder={i ? "Start with an action" : "Ask a question"}
                  onChange={(e) => patch({ hooks: d.hooks.map((h, k) => (k === i ? e.target.value : h)) })}
                />
              </div>
            ))}
          </section>
          {d.shots.map((s, i) => (
            <section key={i} className={card}>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="mr-auto text-lg font-bold text-ink">Shot {i + 1}</h2>
                <button className={btn} disabled={!i} onClick={() => move(i, -1)}>
                  Move up
                </button>
                <button className={btn} disabled={i === d.shots.length - 1} onClick={() => move(i, 1)}>
                  Move down
                </button>
                <button
                  className={btn}
                  disabled={d.shots.length === 1}
                  onClick={() => patch({ shots: d.shots.filter((_, k) => k !== i) })}
                >
                  Remove
                </button>
              </div>
              <label className="block">
                Voiceover
                <textarea
                  className={box}
                  value={s.line}
                  onChange={(e) => shot(i, { line: e.target.value })}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_100px]">
                <label>
                  Camera direction
                  <input
                    className={box}
                    value={s.visual}
                    onChange={(e) => shot(i, { visual: e.target.value })}
                  />
                </label>
                <label>
                  On-screen text
                  <input
                    className={box}
                    value={s.overlay}
                    onChange={(e) => shot(i, { overlay: e.target.value })}
                  />
                </label>
                <label>
                  Seconds
                  <input
                    className={box}
                    type="number"
                    min="1"
                    max="600"
                    value={s.seconds}
                    onChange={(e) => shot(i, { seconds: Math.min(600, Math.max(1, Number(e.target.value))) })}
                  />
                </label>
              </div>
            </section>
          ))}
          <button className={btn} onClick={() => patch({ shots: [...d.shots, blankShot()] })}>
            + Add shot
          </button>
          <section className={card}>
            <h2 className="text-xl font-bold text-ink">Spoken script · {seconds}s planned</h2>
            <p className="whitespace-pre-wrap break-words">{spoken || "Write your lines above."}</p>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                checked={ready}
                disabled={!hook.trim() || !d.shots.some((s) => s.line.trim())}
                onChange={(e) => confirm(e.target.checked)}
              />
              I checked the selected opening and spoken lines.
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                disabled={!ready}
                className="min-h-[50px] rounded-lg bg-iris px-4 font-semibold text-white disabled:opacity-50"
                onClick={() => save("txt")}
              >
                Download voiceover TXT
              </button>
              <button className={btn} onClick={() => save("md")}>
                Internal brief (.md)
              </button>
            </div>
          </section>
        </>
      )}
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={keep}
          onChange={(e) => (e.target.checked ? persist(true) : clearLocal())}
        />
        Keep this draft on this device for 24 hours. Otherwise download before leaving.
      </label>
      <button
        className={btn}
        onClick={() => {
          if (confirmClear()) {
            clearLocal();
            drop();
            set(initial());
            start(false);
            confirm(false);
            say("Draft cleared.");
          }
        }}
      >
        Clear draft
      </button>
      <p role="status">{message}</p>
    </div>
  );
}
function confirmClear() {
  return window.confirm("Delete this draft and all its local references?");
}
