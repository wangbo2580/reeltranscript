"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SubscriptionRecoveryCard } from "@/components/billing/SubscriptionRecoveryCard";
import { trackEvent, trackEventOncePerSession } from "@/lib/analytics";
import { useAuth } from "@/lib/useAuth";

type Billing = {
  plan: "monthly" | "annual" | null;
  status: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  customerId: string | null;
};

type Credits = {
  availableMinutes: number;
  nextExpiryAt: string | null;
};

type Usage =
  | {
      plan: "pro";
      pro: true;
      monthlyLimit: number;
      usedThisMonth: number;
      remaining: number;
      monthlyMinuteLimit: number;
      usedSecondsThisMonth: number;
      remainingSeconds: number;
    }
  | {
      plan: "free";
      pro: false;
      dailyLimit: number;
      usedToday: number;
      remaining: number;
    };

export function AccountClient() {
  const auth = useAuth();
  const [billing, setBilling] = useState<Billing | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [credits, setCredits] = useState<Credits | null>(null);
  const [loadingBilling, setLoadingBilling] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
  const [dataAction, setDataAction] = useState<"export" | "clear" | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (auth.loading) return;
    if (!auth.authenticated) return;
    let active = true;
    Promise.all([
      fetch("/api/billing/status", { credentials: "include", cache: "no-store" }),
      fetch("/api/usage", { credentials: "include", cache: "no-store" }),
    ])
      .then(async ([billingResponse, usageResponse]) => {
        if (!billingResponse.ok || !usageResponse.ok) {
          throw new Error("Could not load account usage.");
        }
        const [billingPayload, usagePayload] = await Promise.all([
          billingResponse.json() as Promise<{ billing?: Billing; credits?: Credits }>,
          usageResponse.json() as Promise<Usage>,
        ]);
        return { billingPayload, usagePayload };
      })
      .then(({ billingPayload, usagePayload }) => {
        if (!active) return;
        const nextBilling = billingPayload.billing ?? null;
        setBilling(nextBilling);
        setCredits(billingPayload.credits ?? null);
        setUsage(usagePayload);
        if (nextBilling?.status === "active") {
          trackEventOncePerSession("subscription_active", { provider: "creem", location: "account" });
        }
        if (nextBilling?.cancelAtPeriodEnd) {
          trackEventOncePerSession("cancel_scheduled", { provider: "creem", location: "account" });
        }
      })
      .catch(() => active && setError("Could not load billing status."))
      .finally(() => active && setLoadingBilling(false));
    return () => {
      active = false;
    };
  }, [auth.authenticated, auth.loading]);

  async function openPortal(location: "account" | "cancellation_recovery" = "account") {
    setPortalLoading(true);
    setError("");
    try {
      const response = await fetch("/api/billing/portal", {
        method: "POST",
        credentials: "include",
      });
      const payload = (await response.json().catch(() => null)) as
        | { portalUrl?: string; error?: string }
        | null;
      if (!response.ok || !payload?.portalUrl) {
        throw new Error(payload?.error || "Could not open billing management.");
      }
      trackEvent("billing_portal_open", { provider: "creem", location });
      trackEvent("portal_open", { provider: "creem", location });
      if (location === "cancellation_recovery") {
        trackEvent("cancellation_recovery_portal_open", { provider: "creem" });
      }
      window.location.href = payload.portalUrl;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open billing management.");
      setPortalLoading(false);
    }
  }

  async function exportData() {
    setDataAction("export");
    setActionMessage("");
    try {
      const response = await fetch("/api/account/export", {
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Could not export your data.");
      const blob = await response.blob();
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.download = `reeltranscript-data-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(href);
      setActionMessage("Your data export has been downloaded.");
      trackEvent("account_data_export", { format: "json" });
    } catch (cause) {
      setActionMessage(cause instanceof Error ? cause.message : "Could not export your data.");
    } finally {
      setDataAction(null);
    }
  }

  async function clearLibrary() {
    if (!window.confirm("Delete every saved Library transcript? This cannot be undone.")) return;
    setDataAction("clear");
    setActionMessage("");
    try {
      const response = await fetch("/api/library", {
        method: "DELETE",
        credentials: "include",
      });
      const payload = (await response.json().catch(() => null)) as
        | { deleted?: number; error?: string }
        | null;
      if (!response.ok) throw new Error(payload?.error || "Could not clear your Library.");
      setActionMessage(`Deleted ${payload?.deleted ?? 0} saved transcript(s).`);
      trackEvent("library_clear_all", { deleted: payload?.deleted ?? 0 });
    } catch (cause) {
      setActionMessage(cause instanceof Error ? cause.message : "Could not clear your Library.");
    } finally {
      setDataAction(null);
    }
  }

  if (auth.loading || (auth.authenticated && loadingBilling)) {
    return <p className="mx-auto max-w-2xl text-muted">Loading your account…</p>;
  }
  if (!auth.authenticated) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-line bg-surface p-8">
        <h1 className="text-3xl font-bold text-ink">Account & billing</h1>
        <p className="mt-3 text-muted">Sign in to view your plan, invoices, and subscription.</p>
        <Link
          href={`/api/auth/login?returnTo=${encodeURIComponent("/account")}`}
          prefetch={false}
          onClick={() => trackEvent("auth_login_click", { location: "account" })}
          className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-iris px-5 font-semibold text-white"
        >
          Sign in with Google
        </Link>
      </section>
    );
  }

  const periodEnd = billing?.currentPeriodEnd
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
        new Date(billing.currentPeriodEnd),
      )
    : null;
  const creditExpiry = credits?.nextExpiryAt
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
        new Date(credits.nextExpiryAt),
      )
    : null;
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold tracking-[-0.03em] text-ink">Account & billing</h1>
      <p className="mt-2 text-muted">{auth.email}</p>

      <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">Current plan</p>
            <p className="mt-2 text-2xl font-bold capitalize text-ink">
              {auth.plan === "pro" ? `Pro ${billing?.plan ?? ""}` : "Free"}
            </p>
            <p className="mt-1 text-sm capitalize text-muted">
              Status: {billing?.status?.replaceAll("_", " ") ?? "no subscription"}
            </p>
          </div>
          {auth.plan !== "pro" ? (
            <Link
              href="/#pricing"
              onClick={() => trackEvent("upgrade_cta_click", { location: "account" })}
              className="rounded-lg bg-iris px-4 py-2 text-sm font-semibold text-white"
            >
              Upgrade
            </Link>
          ) : null}
        </div>

        {periodEnd ? (
          <p className="mt-5 border-t border-linesub pt-4 text-sm text-muted">
            {billing?.cancelAtPeriodEnd ? "Access ends" : "Next renewal"}: {periodEnd}
          </p>
        ) : null}
        {billing?.status === "past_due" ? (
          <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            Payment needs attention. Open billing management to update your payment method.
          </p>
        ) : null}
        {billing?.customerId ? (
          <button
            type="button"
            disabled={portalLoading}
            onClick={() => void openPortal()}
            className="mt-5 rounded-lg border border-iris/50 px-4 py-2 text-sm font-semibold text-irislight disabled:opacity-60"
          >
            {portalLoading ? "Opening…" : "Manage subscription, payment & invoices"}
          </button>
        ) : null}
        {error ? <p className="mt-3 text-sm text-red-400" role="alert">{error}</p> : null}
      </div>

      {billing?.cancelAtPeriodEnd ? (
        <SubscriptionRecoveryCard
          accessEnds={periodEnd}
          portalLoading={portalLoading}
          onOpenPortal={() => void openPortal("cancellation_recovery")}
        />
      ) : null}

      <div className="mt-6 rounded-2xl border border-line bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">
              One-time minute credits
            </p>
            <p className="mt-2 text-2xl font-bold text-ink">
              {credits?.availableMinutes ?? 0} minutes
            </p>
            <p className="mt-1 text-sm text-muted">
              {creditExpiry
                ? `Next credit expiry: ${creditExpiry}`
                : "No active minute pack."}
            </p>
          </div>
          <Link
            href="/?checkout=credits_200#pricing"
            onClick={() => trackEvent("pricing_cta_click", { plan: "credits_200", location: "account" })}
            className="rounded-lg border border-iris/50 px-4 py-2 text-sm font-semibold text-irislight"
          >
            Buy 200 minutes · $4.99
          </Link>
        </div>
        <p className="mt-4 border-t border-linesub pt-4 text-xs leading-5 text-muted">
          One minute credit is charged per started transcription minute. Credit-funded single
          transcripts include one translation and SRT/VTT export; Batch 10 remains a Pro feature.
        </p>
      </div>

      {usage ? (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-6">
          <h2 className="text-lg font-bold text-ink">Usage</h2>
          {usage.pro ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-linesub bg-canvas/45 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                  Transcripts this month
                </p>
                <p className="mt-2 text-2xl font-bold text-ink">
                  {usage.usedThisMonth} / {usage.monthlyLimit}
                </p>
                <p className="mt-1 text-sm text-muted">{usage.remaining} remaining</p>
              </div>
              <div className="rounded-xl border border-linesub bg-canvas/45 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                  Minutes this month
                </p>
                <p className="mt-2 text-2xl font-bold text-ink">
                  {Math.ceil(usage.usedSecondsThisMonth / 60)} / {usage.monthlyMinuteLimit}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {Math.floor(usage.remainingSeconds / 60)} remaining
                </p>
              </div>
              <p className="text-xs leading-5 text-muted sm:col-span-2">
                Pro includes 300 transcripts and 900 transcription minutes each month. Your
                allowance resets monthly; whichever limit is reached first applies.
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-linesub bg-canvas/45 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                Free transcripts today
              </p>
              <p className="mt-2 text-2xl font-bold text-ink">
                {usage.usedToday} / {usage.dailyLimit}
              </p>
              <p className="mt-1 text-sm text-muted">{usage.remaining} remaining today</p>
            </div>
          )}
        </div>
      ) : null}

      <div className="mt-6 rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-lg font-bold text-ink">Your data</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Download your account, usage, billing status, and saved Library content, or remove all
          saved transcripts without affecting your subscription.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={dataAction !== null}
            onClick={() => void exportData()}
            className="min-h-11 rounded-lg border border-iris/50 px-4 text-sm font-semibold text-irislight disabled:opacity-60"
          >
            {dataAction === "export" ? "Preparing export…" : "Download my data"}
          </button>
          <button
            type="button"
            disabled={dataAction !== null}
            onClick={() => void clearLibrary()}
            className="min-h-11 rounded-lg border border-red-400/30 px-4 text-sm font-semibold text-red-300 disabled:opacity-60"
          >
            {dataAction === "clear" ? "Deleting…" : "Delete all Library items"}
          </button>
          <a
            href="mailto:privacy@reeltranscript.com?subject=ReelTranscript%20account%20deletion%20request"
            className="inline-flex min-h-11 items-center rounded-lg border border-line px-4 text-sm font-semibold text-body"
          >
            Request account deletion
          </a>
        </div>
        {actionMessage ? (
          <p className="mt-4 text-sm text-muted" role="status">
            {actionMessage}
          </p>
        ) : null}
      </div>
    </section>
  );
}
