import { SectionLabel } from "@/components/ui/SectionLabel";

const CASES = [
  {
    role: "Content Creator",
    before:
      "Manually re-watching your 3-minute video and typing out the script for your caption. 30 minutes of work.",
    after:
      "Paste the URL. Full transcript in 10 seconds. Trim to 150 characters for your caption.",
    bridge: "Paste the link → Get the text",
  },
  {
    role: "Video Editor",
    before:
      "Creating subtitles manually in Premiere. A 5-minute video takes 45 minutes to caption, one word at a time.",
    after:
      "Download the .srt file with timestamps. Import into Premiere, CapCut, or DaVinci. Done in 2 minutes.",
    bridge: "Download .srt → Import into editor",
  },
  {
    role: "Researcher / Marketer",
    before:
      "Watching 10 competitor videos to understand their messaging. No searchable record left behind.",
    after:
      "Transcribe all 10. Search with Ctrl+F. Pull exact quotes, keywords, and talking points.",
    bridge: "Transcribe → Search → Analyze",
  },
];

export function UseCases() {
  return (
    <section className="px-6 py-[88px]">
      <div className="mx-auto max-w-[1100px]">
        <SectionLabel>Who Uses This</SectionLabel>
        <h2 className="mb-10 mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
          Built for how you actually work
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CASES.map((c) => (
            <div key={c.role} className="rounded-xl border border-line bg-surface p-6">
              <div className="mb-4 text-xs font-bold uppercase tracking-[0.07em] text-iris">
                {c.role}
              </div>
              <p className="mb-3 text-sm leading-[1.65] text-muted">
                <strong className="text-body">Before:</strong> {c.before}
              </p>
              <p className="mb-3 text-sm leading-[1.65] text-muted">
                <strong className="text-body">After:</strong> {c.after}
              </p>
              <p className="text-[13px] font-semibold text-irislight">{c.bridge}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
