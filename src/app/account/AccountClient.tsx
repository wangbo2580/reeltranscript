"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/useAuth";
import { SITE } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const t = Date.parse(iso);
  return Number.isFinite(t) ? new Date(t).toLocaleDateString() : "—";
}

export function AccountClient() {
  const auth = useAuth();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");

  async function openPortal() {
    setOpening(true);
    setError("");
    trackEvent("portal_open", { location: "account" });
    try {
      const res = await fetch("/api/billing/portal", { method: "POST", credentials: "include" });
      const body = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok || !body?.url) throw new Error(body?.error || "Couldn't open the billing portal.");
      window.location.href = body.url;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn't open the billing portal.");
      setOpening(false);
    }
  }

  if (auth.loading) return <p className="mt-6 text-sm text-muted">Loading…</p>;

  if (!auth.authenticated) {
    return (
      <div className="mt-6 rounded-xl border border-line bg-surface p-6 text-center">
        <p className="text-sm text-muted">Sign in to view your account.</p>
        <Link
          href="/api/auth/login"
          prefetch={false}
          className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-iris px-5 text-sm font-semibold text-white"
        >
          Sign in with Google
        </Link>
      </div>
    );
  }

  const isPro = auth.plan === "pro";

  return (
    <div className="mt-6 space-y-4">
      <dl className="grid gap-3 rounded-xl border border-line bg-surface p-5 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-muted">Email</dt>
          <dd className="text-body">{auth.email}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-muted">Plan</dt>
          <dd className="font-semibold text-ink">
            {isPro ? `Pro · ${auth.planKind ?? ""}`.trim() : "Free"}
          </dd>
        </div>
        {isPro ? (
          <div className="flex items-center justify-between">
            <dt className="text-muted">Renews / ends</dt>
            <dd className="text-body">{formatDate(auth.expiresAt)}</dd>
          </div>
        ) : null}
      </dl>

      {isPro ? (
        <div className="rounded-xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">
            Manage your payment method, invoices, or cancel your subscription through the secure
            billing portal.
          </p>
          <button
            type="button"
            onClick={() => void openPortal()}
            disabled={opening}
            className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-iris px-5 text-sm font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60"
          >
            {opening ? "Opening…" : "Manage billing"}
          </button>
          {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}
        </div>
      ) : (
        <div className="rounded-xl border border-iris/30 bg-overlay p-5 text-center">
          <p className="text-sm text-body">Upgrade to Pro for batch research, exports, and more.</p>
          <Link
            href="/#pricing"
            className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-iris px-5 text-sm font-semibold text-white"
          >
            See plans
          </Link>
        </div>
      )}

      <p className="pt-1 text-center text-xs text-muted">
        Need help? Email{" "}
        <a href={`mailto:${SITE.supportEmail}`} className="text-irislight hover:underline">
          {SITE.supportEmail}
        </a>{" "}
        — we reply within 2 business days.
      </p>
    </div>
  );
}
