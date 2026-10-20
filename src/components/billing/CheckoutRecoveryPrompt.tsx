"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { currentFunnelAttribution, trackEvent } from "@/lib/analytics";
import {
  clearRecentCheckoutDeparture,
  hasRecentCheckoutDeparture,
  markRecentCheckoutDeparture,
} from "@/lib/checkout-session";
import {
  FUNNEL_ATTRIBUTION_HEADER,
  serializeFunnelAttribution,
} from "@/lib/funnel-attribution";

type CheckoutPlan = "monthly" | "annual" | "credits_200";
type AbandonmentReason =
  | "tax_or_total"
  | "payment_method"
  | "payment_verification"
  | "checkout_trust"
  | "price_or_value"
  | "not_ready"
  | "technical_error"
  | "other";

type Recovery = {
  requestId: string;
  plan: CheckoutPlan;
  abandonedAt: string;
};

const REASONS: Array<{ value: AbandonmentReason; label: string }> = [
  { value: "tax_or_total", label: "The final total or tax was higher than expected" },
  { value: "payment_method", label: "I couldn't use my preferred payment method" },
  { value: "payment_verification", label: "Payment verification failed or got stuck" },
  { value: "checkout_trust", label: "I wasn't comfortable with the checkout page" },
  { value: "price_or_value", label: "The plan didn't feel worth the price yet" },
  { value: "not_ready", label: "I was only looking and wasn't ready to buy" },
  { value: "technical_error", label: "Something technical went wrong" },
  { value: "other", label: "Another reason" },
];

export function CheckoutRecoveryPrompt() {
  const pathname = usePathname();
  const [recovery, setRecovery] = useState<Recovery | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [reason, setReason] = useState<AbandonmentReason | "">("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname.startsWith("/pro/success")) return;
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const checkRecovery = async () => {
        try {
          const authResponse = await fetch("/api/auth/me", {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          });
          if (!authResponse.ok) throw new Error("Account status is unavailable.");
          const auth = (await authResponse.json()) as {
            authenticated?: boolean;
            plan?: "free" | "pro";
          };
          if (!active || !auth.authenticated) return;

          const recent = hasRecentCheckoutDeparture();
          const response = await fetch(
            `/api/billing/abandonment${recent ? "?recent=1" : ""}`,
            {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
            },
          );
          if (response.status === 401) return;
          if (!response.ok) throw new Error("Recovery status is unavailable.");
          const body = (await response.json()) as { recovery?: Recovery | null };
          if (
            !active ||
            !body.recovery ||
            (auth.plan === "pro" && body.recovery.plan !== "credits_200")
          ) return;
          setRecovery(body.recovery);
          trackEvent("checkout_recovery_prompt_view", {
            plan: body.recovery.plan,
            provider: "creem",
          });
        } catch (fetchError: unknown) {
          if (fetchError instanceof DOMException && fetchError.name === "AbortError") return;
        }
      };
      void checkRecovery();
    }, 1_200);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [pathname]);

  async function continueCheckout() {
    if (!recovery || status === "loading") return;
    setStatus("loading");
    setError("");
    try {
      const response = await fetch("/api/checkout/creem", {
        method: "POST",
        credentials: "include",
        headers: {
          "content-type": "application/json",
          [FUNNEL_ATTRIBUTION_HEADER]: serializeFunnelAttribution(
            currentFunnelAttribution(pathname),
          ),
        },
        body: JSON.stringify({ plan: recovery.plan }),
      });
      const body = (await response.json().catch(() => null)) as
        | { checkoutUrl?: string; redirectUrl?: string; completed?: boolean; error?: string }
        | null;
      if (response.ok && body?.completed && body.redirectUrl) {
        window.location.assign(body.redirectUrl);
        return;
      }
      if (!response.ok || !body?.checkoutUrl) {
        throw new Error(body?.error || "We couldn't reopen the secure checkout.");
      }
      trackEvent("checkout_recovery_continue", { plan: recovery.plan, provider: "creem" });
      markRecentCheckoutDeparture();
      window.location.assign(body.checkoutUrl);
    } catch (checkoutError) {
      setStatus("error");
      setError(checkoutError instanceof Error ? checkoutError.message : "Please try again shortly.");
    }
  }

  async function submitReason() {
    if (!recovery || !reason || status === "loading") return;
    setStatus("loading");
    setError("");
    try {
      const response = await fetch("/api/billing/abandonment", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ requestId: recovery.requestId, reason }),
      });
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(body?.error || "We couldn't save your answer.");
      trackEvent("checkout_abandonment_reason_submitted", { reason, plan: recovery.plan });
      clearRecentCheckoutDeparture();
      setStatus("success");
    } catch (submitError) {
      setStatus("error");
      setError(submitError instanceof Error ? submitError.message : "Please try again shortly.");
    }
  }

  if (!recovery) return null;

  return (
    <aside
      className="fixed bottom-5 left-5 z-[75] w-[calc(100%-2.5rem)] max-w-md rounded-2xl border border-irislight/35 bg-overlay/95 p-5 text-body shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur"
      aria-live="polite"
      aria-label="Checkout recovery"
    >
      {status === "success" ? (
        <div>
          <p className="text-sm font-bold text-ink">Thanks — this helps us improve checkout.</p>
          <button
            type="button"
            onClick={() => setRecovery(null)}
            className="mt-3 text-xs font-semibold text-irislight hover:text-white"
          >
            Close
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-irislight">
                Secure checkout
              </p>
              <h2 className="mt-1 text-lg font-extrabold tracking-[-0.02em] text-ink">
                Continue your {recovery.plan === "credits_200" ? "200-minute pack" : `${recovery.plan} Pro`} purchase
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                We will check the previous Creem checkout and open a secure checkout if needed. You can also tell us what got in the way. No payment details are collected here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRecovery(null)}
              aria-label="Dismiss checkout recovery"
              className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-muted hover:border-irislight hover:text-body"
            >
              Not now
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={status === "loading"}
              onClick={() => void continueCheckout()}
              className="min-h-11 flex-1 rounded-lg bg-iris px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-irisdeep disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === "loading" ? "Opening…" : "Continue secure checkout"}
            </button>
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="min-h-11 rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-muted transition hover:border-irislight hover:text-body"
            >
              Tell us why
            </button>
          </div>

          {expanded ? (
            <div className="mt-4 border-t border-line pt-4">
              <label htmlFor="checkout-abandonment-reason" className="text-xs font-semibold text-muted">
                What stopped you?
              </label>
              <select
                id="checkout-abandonment-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value as AbandonmentReason | "")}
                className="mt-2 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm text-body outline-none focus:border-irislight"
              >
                <option value="">Choose one reason</option>
                {REASONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!reason || status === "loading"}
                onClick={() => void submitReason()}
                className="mt-3 rounded-lg border border-irislight/40 bg-iris/10 px-4 py-2 text-sm font-semibold text-irislight transition hover:bg-iris/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Send answer
              </button>
            </div>
          ) : null}
          {error ? <p className="mt-3 text-sm text-red-400" role="alert">{error}</p> : null}
        </>
      )}
    </aside>
  );
}
