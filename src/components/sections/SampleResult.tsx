import { TrackedLink } from "@/components/TrackedLink";

const SAMPLE_LINES = [
  { time: "0:00", text: "I used to lose the best customer questions after answering them." },
  { time: "0:05", text: "Now I save one useful answer and turn it into a short product demo." },
  { time: "0:11", text: "The question gives me the opening, and the answer gives me the steps." },
  { time: "0:17", text: "I check the wording before sharing the clip with my team." },
];

export function SampleResult() {
  return (
    <section className="px-6 py-[72px]" aria-labelledby="sample-transcript-title">
      <div className="mx-auto grid max-w-[1100px] gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-xl border border-line bg-surface p-6">
          <div className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">Example output · fictional video</div>
          <h2 id="sample-transcript-title" className="mt-3 text-2xl font-bold tracking-[-0.03em] text-ink">
            A TikTok transcript you can actually work with
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted">
            The tool turns speech from a reachable public video into editable text. Timestamps appear
            when the transcription provider returns them; this example is illustrative, not a real
            creator&apos;s video or a promise of perfect recognition.
          </p>
          <ol className="mt-5 space-y-3" aria-label="Illustrative timestamped transcript">
            {SAMPLE_LINES.map((line) => (
              <li key={line.time} className="grid grid-cols-[3rem_1fr] gap-3 border-t border-linesub pt-3 text-sm leading-6">
                <span className="font-mono text-xs text-irislight">{line.time}</span>
                <span className="text-body">{line.text}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-xl border border-linesub bg-canvas p-6">
          <h3 className="text-lg font-bold text-ink">What happens after transcription?</h3>
          <p className="mt-3 text-sm leading-7 text-body">
            Check names and numbers against the video, then copy the spoken text or download TXT.
            If timing is available, a minute pack or Pro can unlock SRT/VTT subtitle exports. You
            choose whether to save a result to your Library.
          </p>
          <div className="mt-5 space-y-3 text-sm">
            <TrackedLink
              href="/tiktok-script-extractor"
              eventName="workflow_path_click"
              eventProps={{ source_page: "/", destination: "/tiktok-script-extractor", intent: "script_analysis", placement: "homepage_sample_result" }}
              className="block rounded-lg border border-line p-3 text-irislight transition-colors hover:border-iris"
            >
              Need the hook, proof, and CTA? Inspect the script structure.
            </TrackedLink>
            <TrackedLink
              href="/translate-tiktok-video-to-english"
              eventName="workflow_path_click"
              eventProps={{ source_page: "/", destination: "/translate-tiktok-video-to-english", intent: "translate_spoken_audio", placement: "homepage_sample_result" }}
              className="block rounded-lg border border-line p-3 text-irislight transition-colors hover:border-iris"
            >
              Need English text? Translate the spoken audio.
            </TrackedLink>
          </div>
        </div>
      </div>
    </section>
  );
}
