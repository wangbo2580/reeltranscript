import { SectionLabel } from "@/components/ui/SectionLabel";

const STEPS = [
  {
    n: "1",
    title: "Paste a Public TikTok Link",
    body: "Copy the URL of a public TikTok and paste it above. No account or credit card is required for your three daily free transcripts.",
  },
  {
    n: "2",
    title: "Review the Transcript",
    body: "Read the spoken words with timestamps when the transcription provider returns them. Correct names, numbers, slang, and noisy-audio mistakes before reuse.",
  },
  {
    n: "3",
    title: "Copy, Download, or Analyze",
    body: "Copy the text, download the available transcript format, save it to your Library, or continue into a source-linked message audit and comparison.",
  },
];

export function HowItWorks() {
  return (
    <section className="px-6 py-[88px]">
      <div className="mx-auto max-w-[1100px]">
        <div className="mb-12">
          <SectionLabel>How It Works</SectionLabel>
          <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
            From a TikTok link to editable text in three steps
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-xl border border-line bg-surface p-6">
              <div className="mb-5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-iris/25 bg-iris/[0.12] text-[13px] font-bold text-irislight">
                {s.n}
              </div>
              <h3 className="mb-2 text-base font-bold text-ink">{s.title}</h3>
              <p className="text-sm leading-[1.65] text-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
