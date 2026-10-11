"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  trackEvent,
  trackEventOncePerSession,
  trackEventOncePerSessionWithKey,
} from "@/lib/analytics";
import { loadPendingWorkflow, pendingWorkflowResumeHref } from "@/lib/pending-workflow";
import {
  clearPendingCreemCheckout,
  clearRecentCheckoutDeparture,
  isConfirmedPurchaseReconcile,
  loadPendingCreemCheckout,
} from "@/lib/checkout-session";

type State = "working" | "success" | "pending" | "error";

export function SuccessClient() {
  const [state, setState] = useState<State>("working");
  const [message, setMessage] = useState("Confirming your Creem payment…");
  const [resumeHref, setResumeHref] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let redirectTimer: number | undefined;

    async function confirm() {
      const params = new URLSearchParams(window.location.search);
      const purchase = params.get("purchase");
      const plan = purchase === "monthly" || purchase === "annual" || purchase === "credits_200"
        ? purchase
        : null;
      const returnedCheckoutId = params.get("checkout_id");
      const checkoutId = returnedCheckoutId && /^[A-Za-z0-9_-]{6,128}$/.test(returnedCheckoutId)
        ? returnedCheckoutId
        : plan
          ? loadPendingCreemCheckout(plan)?.checkoutId ?? null
          : null;
      const creditPurchase = plan === "credits_200";

      for (let attempt = 0; attempt < 12; attempt += 1) {
        let purchaseReconciled = false;
        if (checkoutId && plan) {
          const reconcileResponse = await fetch("/api/billing/reconcile", {
            method: "POST",
            credentials: "include",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ checkoutId }),
          }).catch(() => null);
          const reconcilePayload = reconcileResponse
            ? ((await reconcileResponse.json().catch(() => null)) as { reconciled?: boolean; reconciledPlan?: string | null } | null)
            : null;
          purchaseReconciled = isConfirmedPurchaseReconcile(Boolean(reconcileResponse?.ok), reconcilePayload, plan);
        }
        const response = await fetch("/api/billing/status", {
          credentials: "include",
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as
          | {
              pro?: boolean;
              billing?: { status?: string; plan?: "monthly" | "annual" | null };
            }
          | null;
        if (purchaseReconciled && (creditPurchase || payload?.pro)) {
          if (!cancelled) {
            setState("success");
            clearRecentCheckoutDeparture();
            clearPendingCreemCheckout();
            const pendingWorkflow = loadPendingWorkflow();
            const pendingHref = pendingWorkflow
              ? pendingWorkflowResumeHref(pendingWorkflow)
              : null;
            setResumeHref(pendingHref);
            setMessage(
              creditPurchase
                ? pendingHref
                  ? "Your 200 minute credits are ready. Returning you to your task…"
                  : "Your 200 minute credits are ready to use."
                : pendingHref
                  ? "Pro is active. Returning you to the task you brought to checkout…"
                  : "Pro is active. Your account and billing portal are ready.",
            );
            if (!creditPurchase) trackEvent("subscription_confirmed", { provider: "creem" });
            trackEventOncePerSession("checkout_completed", { provider: "creem" });
            if (!creditPurchase) trackEventOncePerSession("subscription_active", { provider: "creem" });
            if (checkoutId) {
              const plan = creditPurchase ? "credits_200" : (payload?.billing?.plan ?? "monthly");
              const value = plan === "annual" ? 59 : plan === "credits_200" ? 4.99 : 8;
              trackEventOncePerSessionWithKey("purchase", checkoutId, {
                transaction_id: checkoutId,
                provider: "creem",
                platform: "not_applicable",
                surface: "checkout_success",
                workflow_mode: "billing",
                outcome: "succeeded",
                plan,
                currency: "USD",
                value,
                items: [
                  {
                    item_id: plan === "credits_200" ? "reeltranscript_credits_200" : `reeltranscript_pro_${plan}`,
                    item_name: plan === "credits_200"
                      ? "ReelTranscript 200-minute pack"
                      : `ReelTranscript Pro ${plan === "monthly" ? "Monthly" : "Annual"}`,
                    item_category: plan === "credits_200" ? "one_time_credits" : "subscription",
                    price: value,
                    quantity: 1,
                  },
                ],
              });
            }
            if (pendingHref) {
              trackEvent("paid_workflow_return_ready", {
                provider: "creem",
                workflow_mode: pendingWorkflow?.kind ?? "single",
                failure_reason: pendingWorkflow?.failureReason,
              });
              redirectTimer = window.setTimeout(() => window.location.replace(pendingHref), 1_500);
            }
          }
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 2_000));
      }

      if (!cancelled) {
        setState("pending");
        setMessage(
          "Payment was submitted. Creem is still sending the signed confirmation; check Account shortly.",
        );
        trackEvent("checkout_confirmation_pending", { provider: "creem" });
      }
    }

    void confirm().catch(() => {
      if (!cancelled) {
        setState("error");
        setMessage("We couldn't confirm the payment. Check Account or contact support.");
        trackEvent("checkout_confirmation_error", { provider: "creem" });
      }
    });
    return () => {
      cancelled = true;
      if (redirectTimer !== undefined) window.clearTimeout(redirectTimer);
    };
  }, []);

  return (
    <div className="mx-auto flex min-h-screen max-w-xl items-center px-6 py-20">
      <div className="w-full rounded-2xl border border-line bg-surface p-8 text-center">
        <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
          {state === "success" ? "Payment complete" : "Secure checkout"}
        </div>
        <h1 className="text-3xl font-bold tracking-[-0.04em] text-ink">
          {state === "success" ? "Payment confirmed" : "Finishing up"}
        </h1>
        <p className="mt-4 leading-7 text-muted">{message}</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          {state === "success" && resumeHref ? (
            <Link
              href={resumeHref}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-iris px-5 font-semibold text-white"
            >
              Continue your task
            </Link>
          ) : (
            <Link
              href="/account"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-iris px-5 font-semibold text-white"
            >
              Open Account
            </Link>
          )}
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-5 font-semibold text-body"
          >
            Back to ReelTranscript
          </Link>
        </div>
        {state === "pending" || state === "error" ? (
          <a href="mailto:contact@reeltranscript.com" className="mt-5 inline-block text-sm text-irislight">
            Contact support
          </a>
        ) : null}
      </div>
    </div>
  );
}
