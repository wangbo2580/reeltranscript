"use client";
import { useEffect, useRef, useState } from "react";
import { createTrial } from "@/lib/studio";
import { trackEvent } from "@/lib/analytics";
export function SampleResult() {
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const audio = player.current;
    if (!audio || !("IntersectionObserver" in window)) return;
    // The production asset endpoint may ignore byte ranges. A local object URL
    // lets the native timeline seek without restarting the current playback.
    const controller = new AbortController();
    let objectUrl: string | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void fetch("/drawer-check.wav", { signal: controller.signal })
        .then(response => response.ok ? response.blob() : null)
        .then(blob => {
          if (!blob?.size || controller.signal.aborted || !audio.paused || audio.currentTime !== 0) return;
          objectUrl = URL.createObjectURL(blob);
          audio.src = objectUrl;
        })
        .catch(() => { /* Keep the original URL for sequential playback. */ });
    }, { rootMargin: "300px" });
    observer.observe(audio);
    return () => {
      observer.disconnect();
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);
  const [mode, pick] = useState("Transcript");
  const [revised, edit] = useState(false);
  const [notice, say] = useState("");
  const text = `The drawer is ${revised ? "fifteen" : "fifty"} inches wide inside.`;
  const tabs = ["Transcript", "Research", ...(createTrial ? ["Create"] : [])];
  return (
    <section id="example" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-12">
      <p className="text-xs font-bold uppercase tracking-widest text-irislight">
        Original example · No minutes used
      </p>
      <h2 className="mb-5 mt-2 text-3xl font-bold tracking-tight text-ink">Will the divider fit?</h2>
      <p className="mb-3 text-sm leading-6 text-body">
        Listen to this original recording made with synthetic speech. The draft has one deliberate
        error. Play the second line at 00:04, correct it, then check the last instruction at 00:08.
      </p>
      <audio ref={player} className="mb-5 w-full" aria-label="Drawer measurement practice recording" controls preload="none" src="/drawer-check.wav" />
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex gap-2 border-b border-line px-3">
          {tabs.map((t) => (
            <button
              key={t}
              aria-pressed={mode === t}
              className="min-h-12 border-b-2 border-transparent px-2 text-sm text-muted aria-pressed:border-irislight aria-pressed:text-ink sm:px-4"
              onClick={() => {
                pick(t);
                trackEvent("example_viewed", { surface: t });
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="space-y-4 p-5 text-body sm:p-7">
          {mode === "Transcript" ? (
            <>
              <p className="flex gap-4">
                <span className="font-mono text-sm text-irislight">00:00</span>This divider looked right until
                I shut the drawer.
              </p>
              <p className="flex gap-4">
                <span className="font-mono text-sm text-irislight">00:04</span>
                <span>
                  The drawer is{" "}
                  <strong className="rounded bg-iris/20 px-1 text-ink">
                    {revised ? "fifteen" : "fifty"}
                  </strong>{" "}
                  inches wide inside.
                </span>
              </p>
              <p className="flex gap-4">
                <span className="font-mono text-sm text-irislight">00:08</span>
                Measure between the rails before you cut.
              </p>
              <p className="text-sm text-muted">
                The speaker said fifteen. Correct the measurement before quoting it.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  className="min-h-11 rounded-lg bg-iris px-4 text-sm font-semibold text-white"
                  onClick={() => {
                    edit(!revised);
                    say("");
                  }}
                >
                  {revised ? "Restore first pass" : "Change fifty to fifteen"}
                </button>
                <button
                  className="min-h-11 rounded-lg border border-line px-4 text-sm"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(text);
                      say("Line copied");
                    } catch {
                      say("Select the line above to copy it.");
                    }
                  }}
                >
                  Copy line
                </button>
                <span role="status" className="text-xs">
                  {notice}
                </span>
              </div>
            </>
          ) : mode === "Research" ? (
            <>
              <p>
                <strong className="text-irislight">A · 00:00</strong> “This divider looked right until I shut
                the drawer.”
              </p>
              <p>A problem opens the clip. Check the measurement at 00:04.</p>
              <p>
                <strong className="text-irislight">B · Timing unavailable</strong> “Grab a tape measure before
                you order anything.”
              </p>
              <p>An instruction opens the clip. No dimensions are given.</p>
              <a href="/batch" className="inline-block py-3 text-irislight">
                Compare your own videos →
              </a>
            </>
          ) : (
            <>
              <p>“Here’s where to put the tape measure.”</p>
              <p className="text-muted">Close-up of the tape touching the inside edge.</p>
              <p>“Measure from one inside wall to the other. Write that number down before you shop.”</p>
              <a href="/create" className="inline-block py-3 text-irislight">
                Start my script →
              </a>
            </>
          )}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted">
        Illustrative script written for this example. Check names and numbers against your recording.
      </p>
      <nav aria-label="Transcript tools" className="mt-3 flex flex-wrap gap-x-5 text-sm text-irislight">
        <a className="py-3 hover:underline" href="/tiktok-transcript-with-timestamps">
          Check timestamps
        </a>
        <a className="py-3 hover:underline" href="/tiktok-script-extractor">
          Extract the script
        </a>
        <a className="py-3 hover:underline" href="/translate-tiktok-video-to-english">
          Translate to English
        </a>
        <a className="py-3 hover:underline" href="/guides/real-tiktok-transcript">
          How to verify a transcript
        </a>
      </nav>
    </section>
  );
}
