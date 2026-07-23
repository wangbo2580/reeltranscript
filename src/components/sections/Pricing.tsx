"use client";

import { SectionLabel } from "@/components/ui/SectionLabel";
import { PRICING } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";
import { useAuth } from "@/lib/useAuth";
import { useEffect, useRef, useState } from "react";

const PENDING_PLAN_COOKIE = "rt_pending_plan";

function setPendingPlan(plan: string) {
  document.cookie = `${PENDING_PLAN_COOKIE}=${plan}; Max-Age=900; Path=/; SameSite=Lax`;
}
function takePendingPlan(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)rt_pending_plan=([^;]+)/);
  if (!match) return null;
  document.cookie = `${PENDING_PLAN_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
  return match[1];
}

export function Pricing() {
  const auth = useAuth();
  const [checkoutPlan, setCheckoutPlan] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState("");
  const resumedRef = useRef(false);

  useEffect(() => {
    trackEvent("pricing_view");
  }, []);

  // Resume a checkout the user started before being sent to sign in.
  useEffect(() => {
    if (auth.loading || !auth.authenticated || resumedRef.current) return;
    const pending = takePendingPlan();
    if (pending === "monthly" || pending === "annual") {
      resumedRef.current = true;
      void handleCheckout(pending);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.loading, auth.authenticated]);

  function handleFree() {
    trackEvent("pricing_cta_click", { plan: "free" });
    document.getElementById("top")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleCheckout(plan: "monthly" | "annual") {
    trackEvent("checkout_start", { plan });
    setCheckoutError("");
    if (!auth.authenticated) {
      // Remember the choice across the OAuth round trip, then sign in.
      setPendingPlan(plan);
      window.location.href = "/api/auth/login";
      return;
    }
    setCheckoutPlan(plan);
    try {
      const response = await fetch("/api/checkout/creem", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const body = (await response.json().catch(() => null)) as {
        checkoutUrl?: string;
        error?: string;
      } | null;
      if (!response.ok || !body?.checkoutUrl) {
        throw new Error(body?.error || "Couldn't start checkout.");
      }
      trackEvent("checkout_redirect", { plan });
      window.location.href = body.checkoutUrl;
    } catch (error) {
      trackEvent("checkout_error", { plan });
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
                      {checkoutPlan === "monthly" ? "Opening checkout…" : "Get Pro — $8/month"}
                    </button>
                    <button
                      type="button"
                      disabled={checkoutPlan !== null || auth.loading || auth.plan === "pro"}
                      onClick={() => handleCheckout("annual")}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-iris/50 bg-transparent text-[14px] font-semibold text-irislight transition-colors hover:bg-iris/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {checkoutPlan === "annual" ? "Opening checkout…" : "Save with annual — $49/year"}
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
