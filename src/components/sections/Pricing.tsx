"use client";

import { SectionLabel } from "@/components/ui/SectionLabel";
import { PRICE, PRICING, SUBSCRIPTIONS_AVAILABLE } from "@/lib/site";
import {
  currentFunnelAttribution,
  failureCategory,
  trackEvent,
  trackEventOncePerSession,
} from "@/lib/analytics";
import { useAuth } from "@/lib/useAuth";
import { useCallback, useEffect, useRef, useState } from "react";
import { markRecentCheckoutDeparture, rememberPendingCreemCheckout } from "@/lib/checkout-session";
import { loadPendingWorkflow } from "@/lib/pending-workflow";
import {
  FUNNEL_ATTRIBUTION_HEADER,
  landingFamilyFromPath,
  serializeFunnelAttribution,
} from "@/lib/funnel-attribution";

type CheckoutPlan = "monthly" | "annual" | "credits_200";

function commerceDetails(plan: CheckoutPlan) {
  const value = plan === "monthly" ? 8 : plan === "annual" ? 59 : 4.99;
  const credits = plan === "credits_200";
  return {
    currency: "USD",
    value,
    items: [
      {
        item_id: credits ? "reeltranscript_credits_200" : `reeltranscript_pro_${plan}`,
        item_name: credits
          ? "ReelTranscript 200-minute pack"
          : `ReelTranscript Pro ${plan === "monthly" ? "Monthly" : "Annual"}`,
        item_category: credits ? "one_time_credits" : "subscription",
        price: value,
        quantity: 1,
      },
    ],
  };
}

export function Pricing() {
  const auth = useAuth();
  const [checkoutPlan, setCheckoutPlan] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [existingCheckoutPlan, setExistingCheckoutPlan] = useState<CheckoutPlan | null>(null);
  const autoCheckoutStarted = useRef(false);
  const sectionRef = useRef<HTMLElement>(null);

  function handleFree() {
    trackEvent("pricing_cta_click", { plan: "free" });
    document.getElementById("top")?.scrollIntoView({ behavior: "smooth" });
  }

  const handleCheckout = useCallback(
    async (plan: CheckoutPlan) => {
      trackEvent("pricing_cta_click", { plan });
      trackEvent("upgrade_cta_click", { plan, location: "pricing" });
      trackEvent("select_item", { plan, provider: "creem", ...commerceDetails(plan) });
      setCheckoutError("");
      setExistingCheckoutPlan(null);
      if (!auth.authenticated) {
        trackEvent("checkout_login_required", { plan, provider: "creem" });
        const returnTo = `/?checkout=${plan}#pricing`;
        const loginUrl = new URL("/api/auth/login", window.location.origin);
        loginUrl.searchParams.set("returnTo", returnTo);
        window.location.assign(loginUrl.toString());
        return;
      }
      setCheckoutPlan(plan);
      let responseStatus: number | undefined;
      try {
        trackEvent("checkout_start", {
          plan,
          provider: "creem",
          platform: "not_applicable",
          surface: "pricing",
          workflow_mode: "billing",
          outcome: "started",
        });
        trackEvent("begin_checkout", { plan, provider: "creem", ...commerceDetails(plan) });
        const attribution = currentFunnelAttribution(window.location.pathname);
        const pendingWorkflow = loadPendingWorkflow();
        if (pendingWorkflow) {
          attribution.landingFamily = landingFamilyFromPath(pendingWorkflow.returnPath);
        }
        const response = await fetch("/api/checkout/creem", {
          method: "POST",
          credentials: "include",
          headers: {
            "content-type": "application/json",
            [FUNNEL_ATTRIBUTION_HEADER]: serializeFunnelAttribution(attribution),
          },
          body: JSON.stringify({ plan }),
        });
        responseStatus = response.status;
        const body = (await response.json().catch(() => null)) as {
          checkoutUrl?: string;
          checkoutId?: string;
          redirectUrl?: string;
          completed?: boolean;
          resumed?: boolean;
          plan?: CheckoutPlan;
          code?: string;
          existingPlan?: CheckoutPlan;
          error?: string;
        } | null;
        if (
          response.status === 409 &&
          body?.code === "checkout_plan_conflict" &&
          (body.existingPlan === "monthly" ||
            body.existingPlan === "annual" ||
            body.existingPlan === "credits_200")
        ) {
          setExistingCheckoutPlan(body.existingPlan);
        }
        if (response.ok && body?.completed && body.redirectUrl) {
          window.location.href = body.redirectUrl;
          return;
        }
        if (!response.ok || !body?.checkoutUrl) {
          throw new Error(body?.error || "Couldn't start checkout.");
        }
        trackEvent(body.resumed ? "checkout_resumed" : "checkout_created", {
          plan: body.plan ?? plan,
          provider: "creem",
        });
        trackEvent("checkout_redirect", { plan, provider: "creem" });
        if (body.checkoutId) rememberPendingCreemCheckout(body.checkoutId, body.plan ?? plan);
        markRecentCheckoutDeparture();
        window.location.href = body.checkoutUrl;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Couldn't start checkout.";
        setCheckoutError(message);
        trackEvent("checkout_error", {
          plan,
          provider: "creem",
          reason: failureCategory(message, responseStatus),
        });
        setCheckoutPlan(null);
      }
    },
    [auth.authenticated],
  );

  useEffect(() => {
    if (auth.loading || !auth.authenticated || autoCheckoutStarted.current) return;
    const pendingPlan = new URLSearchParams(window.location.search).get("checkout");
    if (pendingPlan !== "monthly" && pendingPlan !== "annual" && pendingPlan !== "credits_200") return;
    autoCheckoutStarted.current = true;
    const timer = window.setTimeout(() => void handleCheckout(pendingPlan), 0);
    return () => window.clearTimeout(timer);
  }, [auth.authenticated, auth.loading, handleCheckout]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        trackEventOncePerSession("pricing_view", {
          platform: "not_applicable",
          surface: "homepage_pricing",
          workflow_mode: "billing",
          outcome: "viewed",
        });
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} id="pricing" className="scroll-mt-20 px-6 py-[88px]">
      <div className="mx-auto max-w-[1100px]">
        <SectionLabel>Pricing</SectionLabel>
        <h2 className="mb-2 mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
          Pro is for repeated video workflows
        </h2>
        <p className="mb-12 text-[15px] text-muted">
          Prove transcripts, subtitles, translation, or a three-video evidence audit free. Upgrade when higher
          limits, longer sources, and repeated projects save recurring work.
        </p>

        <div className="mx-auto grid max-w-[1100px] grid-cols-1 gap-4 md:grid-cols-3">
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
              ) : plan.id === "credits" ? (
                <div className="mt-6 mb-6">
                  <button
                    type="button"
                    disabled={!SUBSCRIPTIONS_AVAILABLE || checkoutPlan !== null || auth.loading}
                    onClick={() => {
                      if (SUBSCRIPTIONS_AVAILABLE) void handleCheckout("credits_200");
                    }}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-iris/50 bg-transparent text-[14px] font-semibold text-irislight transition-colors hover:bg-iris/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {!SUBSCRIPTIONS_AVAILABLE
                      ? "Payments pending approval"
                      : checkoutPlan === "credits_200"
                        ? "Opening secure checkout…"
                        : "Buy 200 minutes — $4.99"}
                  </button>
                </div>
              ) : (
                <div className="mt-6 mb-6">
                  <div className="grid gap-2">
                    <button
                      type="button"
                      disabled={
                        !SUBSCRIPTIONS_AVAILABLE ||
                        checkoutPlan !== null ||
                        auth.loading ||
                        auth.plan === "pro"
                      }
                      onClick={() => {
                        if (SUBSCRIPTIONS_AVAILABLE) void handleCheckout("monthly");
                      }}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-irislight/35 bg-iris text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {!SUBSCRIPTIONS_AVAILABLE
                        ? "Payments pending approval"
                        : checkoutPlan === "monthly"
                          ? "Opening secure checkout…"
                          : `Get Pro — ${PRICE.proMonthly}/month`}
                    </button>
                    <button
                      type="button"
                      disabled={
                        !SUBSCRIPTIONS_AVAILABLE ||
                        checkoutPlan !== null ||
                        auth.loading ||
                        auth.plan === "pro"
                      }
                      onClick={() => {
                        if (SUBSCRIPTIONS_AVAILABLE) void handleCheckout("annual");
                      }}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-iris/50 bg-transparent text-[14px] font-semibold text-irislight transition-colors hover:bg-iris/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {!SUBSCRIPTIONS_AVAILABLE
                        ? `Annual ${PRICE.proAnnual}/year — pending approval`
                        : checkoutPlan === "annual"
                          ? "Opening secure checkout…"
                          : `Save with annual — ${PRICE.proAnnual}/year`}
                    </button>
                  </div>
                  {!SUBSCRIPTIONS_AVAILABLE && (
                    <p className="mt-3 text-center text-[12px] text-irislight" role="status">
                      Creem review is in progress. Subscription checkout will open after approval.
                    </p>
                  )}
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
        <p className="mx-auto mt-5 max-w-2xl text-center text-sm leading-6 text-muted">
          A 61-second clip uses 2 pack minutes. A pack covers one translation per paid transcript. Compare up
          to 3 videos with a pack or 10 with Pro.
        </p>
        <p className="mx-auto mt-2 max-w-2xl text-center text-sm leading-6 text-muted">
          Request a refund within 7 days for an unused pack or a first subscription on a new account
          with fewer than 20 Pro transcriptions. At exactly 20, we review your request manually.
          Renewals generally do not qualify. Your statutory rights still apply.{" "}
          <a href="/account" className="text-irislight underline">
            Manage your plan
          </a>{" "}
          ·{" "}
          <a href="/refund" className="text-irislight underline">
            Refund policy
          </a>
        </p>
        {SUBSCRIPTIONS_AVAILABLE && checkoutError && (
          <div className="mt-4 text-center text-sm" role="alert">
            <p className="text-red-400">{checkoutError}</p>
            {existingCheckoutPlan ? (
              <button
                type="button"
                onClick={() => void handleCheckout(existingCheckoutPlan)}
                className="mt-3 rounded-lg border border-irislight/40 bg-iris/10 px-4 py-2 font-semibold text-irislight transition hover:bg-iris/20"
              >
                Continue{" "}
                {existingCheckoutPlan === "credits_200"
                  ? "minute pack"
                  : existingCheckoutPlan === "monthly"
                    ? "monthly"
                    : "annual"}{" "}
                checkout
              </button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
