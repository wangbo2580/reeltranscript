import { TranscribeTool } from "@/components/TranscribeTool";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { PLATFORMS } from "@/lib/site";

export function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pb-20 pt-[104px]">
      <div className="glow-hero" />
      <div className="relative z-10 mx-auto max-w-[720px] text-center">
        <div className="mb-6 flex justify-center">
          <SectionLabel withDot>Free to use · No account needed</SectionLabel>
        </div>

        <h1 className="h-display mb-5 text-4xl font-extrabold text-ink sm:text-5xl lg:text-[4rem]">
          TikTok Transcript Generator.
          <br />
          <span className="text-irislight">From video to script structure.</span>
        </h1>

        <p className="mx-auto mb-10 max-w-[480px] text-[17px] leading-[1.7] text-muted sm:text-lg">
          Paste a public TikTok URL. Get the full transcript, timestamps, and a reviewable
          Hook, Problem, Solution, Proof, and CTA draft.
        </p>

        <div className="mx-auto max-w-[640px]">
          <TranscribeTool />
        </div>

        <p className="mt-5 text-[13px] text-muted">
          Try without signup &nbsp;·&nbsp; Save only when you choose &nbsp;·&nbsp; No credit card
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {PLATFORMS.map((p) => (
            <span
              key={p}
              className="inline-flex items-center gap-1.5 rounded-full border border-iris/[0.18] bg-iris/[0.06] px-3 py-[5px] text-xs font-medium text-[#c9d1d9]"
            >
              <span className="h-[5px] w-[5px] flex-shrink-0 rounded-full bg-iris" />
              {p}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
