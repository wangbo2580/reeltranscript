"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";

type State = "working" | "success" | "pending" | "error";

export function SuccessClient() {
  const [state, setState] = useState<State>("working");
  const [message, setMessage] = useState("Confirming your purchase…");

  useEffect(() => {
    let cancelled = false;
    trackEvent("checkout_completed", { location: "success" });

    async function confirm() {
      // Nudge a server-side reconciliation in case the webhook is delayed. Creem
      // appends the checkout id to the success_url.
      const checkoutId = new URLSearchParams(window.location.search).get("checkout_id");
      if (checkoutId) {
        await fetch("/api/billing/reconcile", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ checkoutId }),
        }).catch(() => {});
      }

      for (let attempt = 0; attempt < 8 && !cancelled; attempt += 1) {
        const response = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
        const auth = (await response.json().catch(() => null)) as { plan?: string } | null;
        if (auth?.plan === "pro") {
          if (!cancelled) {
            setState("success");
            setMessage("Pro is active. Your account is ready.");
            trackEvent("subscription_active", { location: "success" });
          }
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }

      if (!cancelled) {
        setState("pending");
        setMessage("Your payment went through. Pro can take a moment to activate.");
      }
    }

    confirm().catch(() => {
      if (!cancelled) {
        setState("error");
        setMessage("We couldn't confirm the purchase. Please contact support.");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto flex min-h-screen max-w-xl items-center px-6 py-20">
      <div className="w-full rounded-2xl border border-line bg-surface p-8 text-center">
        <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
          {state === "success" ? "Payment complete" : "Secure checkout"}
        </div>
        <h1 className="text-3xl font-bold tracking-[-0.04em] text-ink">
          {state === "success" ? "Welcome to Pro" : "Finishing up"}
        </h1>
        <p className="mt-4 leading-7 text-muted">{message}</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-iris px-5 font-semibold text-white"
          >
            Back to ReelTranscript
          </Link>
          <Link
            href="/account"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-5 font-semibold text-body"
          >
            Manage plan
          </Link>
          {state === "pending" || state === "error" ? (
            <a
              href="mailto:support@reeltranscript.com"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-5 font-semibold text-body"
            >
              Contact support
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
