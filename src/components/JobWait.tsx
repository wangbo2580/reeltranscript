"use client";

import { jobLabels, type JobStage } from "@/lib/job-progress";
import { useEffect, useState } from "react";

// Time the wait, never infer provider progress from a timer.
export function JobWait({ stage, file = false, label }: { stage: JobStage; file?: boolean; label?: string }) {
  const labels = file ? ["File", "Upload", "Speech", "Text"] : ["Link", "Media", "Speech", "Text"];
  const current = stage === "preparing" || stage === "translating" ? 3
    : ["submitting", "queued", "recognizing"].includes(stage) ? 2
    : ["resolving", "uploading", "validatingUpload"].includes(stage) ? 1 : 0;
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const tick = window.setInterval(() => setSeconds(Math.floor((performance.now() - start) / 1000)), 1000);
    return () => window.clearInterval(tick);
  }, []);

  return (
    <div className="mt-3 flex items-start gap-3 rounded-xl border border-iris/30 bg-iris/[0.08] p-3 text-left text-sm text-body">
      <span aria-hidden="true" className="mt-0.5 size-4 shrink-0 rounded-full border-2 border-irislight border-t-transparent motion-safe:animate-spin" />
      <div className="min-w-0 flex-1">
        <p role="status" className="font-semibold text-ink">{label ?? jobLabels[stage]}</p>
        {stage !== "checkingReceipt" && stage !== "translating" && (
          <ol aria-label="Transcription stages" className="my-3 grid grid-cols-4 gap-1 text-[11px]">
            {labels.map((name, index) => (
              <li key={name} aria-current={index === current ? "step" : undefined}
                className={index < current ? "text-emerald-300" : index === current ? "text-ink" : "text-muted"}>
                <span className={`mb-1 block h-1.5 rounded-full ${index < current ? "bg-emerald-400" : index === current ? "bg-irislight motion-safe:animate-pulse" : "bg-line"}`} />
                {name}
              </li>
            ))}
          </ol>
        )}
        <p className="mt-1 text-muted">
          {stage === "queued" ? "Audio submitted. Waiting for recognition to start." : seconds >= 30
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
