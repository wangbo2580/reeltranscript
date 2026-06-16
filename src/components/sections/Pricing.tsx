"use client";

import { SectionLabel } from "@/components/ui/SectionLabel";
import { PRICING } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";

export function Pricing() {
  // Free scrolls to the hero tool. Pro/Lifetime checkout is wired to PayPal
  // during front/back-end integration (ship-backend) — for now we track intent
  // and route the user to the tool. No mock checkout.
  function handleCta(plan: string) {
    trackEvent("pricing_cta_click", { plan });
    document.getElementById("top")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section id="pricing" className="scroll-mt-20 px-6 py-[88px]">
      <div className="mx-auto max-w-[1100px]">
        <SectionLabel>Pricing</SectionLabel>
        <h2 className="mb-2 mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
          Simple. No gotchas.
        </h2>
        <p className="mb-12 text-[15px] text-muted">
          Free to start, upgrade when you&apos;re ready.
        </p>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {PRICING.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-2xl p-7 ${
                plan.featured
                  ? "featured-band shadow-featured overflow-hidden border border-iris/50 bg-overlay"
                  : "border border-line bg-canvas"
              }`}
            >
              <div className="mb-1 flex items-start justify-between">
                <div className="text-base font-bold text-ink">{plan.name}</div>
                {plan.badge && (
                  <span className="rounded bg-iris/[0.12] px-2 py-[3px] text-[10px] font-bold uppercase tracking-[0.07em] text-irislight">
                    {plan.badge}
                  </span>
                )}
              </div>
              <div className="mb-5 text-[13px] text-muted">{plan.priceNote}</div>
              <div className="mb-1 text-[2.2rem] font-extrabold tracking-[-0.04em] text-ink">
                {plan.price}
                {plan.priceSuffix && (
                  <span className="text-base font-normal text-muted">{plan.priceSuffix}</span>
                )}
              </div>

              {plan.id === "free" ? (
                <button
                  type="button"
                  onClick={() => handleCta(plan.id)}
                  className="mt-6 mb-6 inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-line bg-transparent text-[15px] font-semibold text-body transition-colors hover:border-iris hover:text-ink"
                >
                  {plan.cta.label}
                </button>
              ) : (
                // Paid checkout (PayPal) is built in the backend but not yet wired
                // to the frontend — keep these disabled until ship-deploy/integration.
                <div className="mt-6 mb-6">
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="Checkout opens soon — the free tool works right now."
                    className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center rounded-lg border border-linesub bg-linesub/40 text-[15px] font-semibold text-faint"
                  >
                    {plan.cta.label}
                  </button>
                  <p className="mt-2 text-center text-[11px] text-muted">
                    💳 Checkout opens soon — the free tool works now
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-[11px]">
                {plan.features.map((f) => (
                  <div key={f} className="flex items-start gap-2 text-[13px] text-body">
                    <span className="flex-shrink-0 text-irislight">✓</span>
                    {f}
                  </div>
                ))}
              </div>

              {plan.smallPrint && (
                <p className="mt-5 text-[11px] leading-[1.5] text-muted">{plan.smallPrint}</p>
              )}
              <p className="mt-2 text-[11px] text-muted">{plan.cta.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
