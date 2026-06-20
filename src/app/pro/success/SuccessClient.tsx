"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type State = "working" | "success" | "pending" | "error";

export function SuccessClient() {
  const [state, setState] = useState<State>("working");
  const [message, setMessage] = useState("Confirming your PayPal purchase…");

  useEffect(() => {
    let cancelled = false;

    async function confirm() {
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
          cache: "no-store",
        });
        const auth = (await response.json().catch(() => null)) as { plan?: string } | null;
        if (auth?.plan === "pro") {
          if (!cancelled) {
            setState("success");
            setMessage("Pro is active. Your account is ready.");
          }
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }

      if (!cancelled) {
        setState("pending");
        setMessage("PayPal approved the purchase. We're still waiting for confirmation.");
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
          {state === "success" ? "Payment complete" : "PayPal checkout"}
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
