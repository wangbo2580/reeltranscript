"use client";

import { SectionLabel } from "@/components/ui/SectionLabel";
import { PRICING } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";
import { useAuth } from "@/lib/useAuth";
import { useState } from "react";

export function Pricing() {
  const auth = useAuth();
  const [checkoutPlan, setCheckoutPlan] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState("");

  function handleFree() {
    trackEvent("pricing_cta_click", { plan: "free" });
    document.getElementById("top")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleCheckout(plan: "monthly" | "annual") {
    trackEvent("pricing_cta_click", { plan });
    setCheckoutError("");
    if (!auth.authenticated) {
      window.location.href = "/api/auth/login";
      return;
    }
    setCheckoutPlan(plan);
    try {
      const response = await fetch("/api/checkout/paypal", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const body = (await response.json().catch(() => null)) as {
        approveUrl?: string;
        error?: string;
      } | null;
      if (!response.ok || !body?.approveUrl) {
        throw new Error(body?.error || "Couldn't start checkout.");
      }
      window.location.href = body.approveUrl;
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Couldn't start checkout.");
      setCheckoutPlan(null);
    }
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

        <div className="mx-auto grid max-w-[760px] grid-cols-1 gap-4 md:grid-cols-2">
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
                  onClick={handleFree}
                  className="mt-6 mb-6 inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-line bg-transparent text-[15px] font-semibold text-body transition-colors hover:border-iris hover:text-ink"
                >
                  {plan.cta.label}
                </button>
              ) : (
                <div className="mt-6 mb-6">
                  <div className="grid gap-2">
                    <button
                      type="button"
                      disabled={checkoutPlan !== null || auth.loading || auth.plan === "pro"}
                      onClick={() => handleCheckout("monthly")}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-irislight/35 bg-iris text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {checkoutPlan === "monthly" ? "Opening PayPal…" : "Get Pro — $7/month"}
                    </button>
                    <button
                      type="button"
                      disabled={checkoutPlan !== null || auth.loading || auth.plan === "pro"}
                      onClick={() => handleCheckout("annual")}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-iris/50 bg-transparent text-[14px] font-semibold text-irislight transition-colors hover:bg-iris/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {checkoutPlan === "annual" ? "Opening PayPal…" : "Save with annual — $49/year"}
                    </button>
                  </div>
                  {auth.plan === "pro" && (
                    <p className="mt-2 text-center text-[11px] text-irislight">
                      Your account already has Pro access.
                    </p>
                  )}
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
        {checkoutError && (
          <p className="mt-4 text-center text-sm text-red-400" role="alert">
            {checkoutError}
          </p>
        )}
      </div>
    </section>
  );
}
