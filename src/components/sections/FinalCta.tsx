import { Button } from "@/components/ui/Button";

export function FinalCta() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto max-w-[680px]">
        <div className="relative overflow-hidden rounded-[20px] border border-line bg-canvas px-4 py-10 sm:px-10 sm:py-[60px] text-center">
          <div className="glow-cta" />
          <div className="relative z-10">
            <h2 className="h-display mb-4 text-[2rem] font-extrabold text-ink">
              Still replaying the same line?
              <br />
              <span className="text-irislight">Keep the words you need.</span>
            </h2>
            <p className="mb-8 text-base leading-[1.65] text-muted">
              Paste a public TikTok link and check the transcript before you copy it.
            </p>
            <Button href="#transcript-tool" className="px-8 py-3.5 text-base">
              Get my TikTok transcript
            </Button>
            <p className="mt-3 text-[13px] text-muted">
              No account needed · 3 free per day · Upgrade anytime
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
