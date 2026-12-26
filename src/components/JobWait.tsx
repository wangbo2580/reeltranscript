"use client";

import { useEffect, useState } from "react";

// Time the wait, never infer provider progress from a timer.
export function JobWait({ label }: { label: string }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const tick = window.setInterval(() => setSeconds(Math.floor((performance.now() - start) / 1000)), 1000);
    return () => window.clearInterval(tick);
  }, []);

  return (
    <div className="mt-3 flex items-start gap-3 rounded-xl border border-iris/30 bg-iris/[0.08] p-3 text-left text-sm text-body">
      <span aria-hidden="true" className="mt-0.5 size-4 shrink-0 rounded-full border-2 border-irislight border-t-transparent motion-safe:animate-spin" />
      <div className="min-w-0 flex-1" role="status">
        <p className="font-semibold text-ink">{label}</p>
        <p className="mt-1 text-muted">
          {seconds >= 30
            ? "Still waiting for a response. Keep this tab open to avoid a duplicate request."
            : seconds >= 10
              ? "Longer clips can take more time. Keep this tab open. No need to submit again."
              : "Keep this tab open. Your result will appear here."}
        </p>
      </div>
      <span role="timer" aria-live="off" className="font-semibold tabular-nums text-irislight">{seconds}s</span>
    </div>
  );
}
