import { Button } from "@/components/ui/Button";

export function FinalCta() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto max-w-[680px]">
        <div className="relative overflow-hidden rounded-[20px] border border-line bg-canvas px-10 py-[60px] text-center">
          <div className="glow-cta" />
          <div className="relative z-10">
            <h2 className="h-display mb-4 text-[2rem] font-extrabold text-ink">
              You already found the references.
              <br />
              <span className="text-irislight">Now make the evidence usable.</span>
            </h2>
            <p className="mb-8 text-base leading-[1.65] text-muted">
              Compare up to three public videos, review the message fields, and export the audit. No account required.
            </p>
            <Button href="/batch" className="px-8 py-3.5 text-base">
              Build a Free Evidence Audit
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
