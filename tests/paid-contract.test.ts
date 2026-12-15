import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  FOOTER_GROWTH_LINKS,
  PRICING,
  PRICE,
  PUBLIC_FEATURES,
  NAV,
} from "../src/lib/site";
import { STATIC_ROUTES } from "../src/lib/seo-pages";
import {
  billableCreditMinutes,
  planCreditAllocations,
} from "../src/server/credits";
import {
  billingPeriodStart,
  evaluateBudget,
  freeDailyLimitOutcome,
  freeDurationOutcome,
  PRICING_ANCHOR,
} from "../src/server/quota";
import {
  isConfirmedPurchaseReconcile,
  parsePendingCreemCheckout,
  parseRecentCheckoutDeparture,
  RECENT_CHECKOUT_TTL_MS,
} from "../src/lib/checkout-session";

test("paid contract remains backward compatible while acquisition expands", () => {
  const pro = PRICING.find((plan) => plan.id === "pro");
  assert.ok(pro);

  assert.equal(PRICE.proMonthly, "$8");
  assert.equal(PRICE.proAnnual, "$59");
  assert.equal(PRICE.creditPack, "$4.99");
  assert.equal(pro.price, "$8");
  assert.match(pro.priceNote, /\$59\/year/);
  assert.ok(pro.features.some((feature) => feature.includes("300 transcripts")));
  assert.ok(pro.features.some((feature) => feature.includes("900 transcription minutes")));
  assert.ok(pro.features.some((feature) => feature.includes("60 minutes")));
  assert.ok(pro.features.some((feature) => feature.includes("up to 10 URLs")));
  assert.ok(pro.features.some((feature) => feature.includes("Library")));
  assert.ok(pro.features.some((feature) => feature.includes("SRT & VTT")));
});

test("provider-backed translator is public only after its production canary passed", () => {
  assert.equal(PUBLIC_FEATURES.subtitleDownloader, true);
  assert.equal(PUBLIC_FEATURES.translator, true);
  assert.ok(NAV.some((item) => item.href === "/tiktok-subtitle-downloader"));
  assert.ok(NAV.some((item) => item.href === "/tiktok-translator"));
  assert.ok(STATIC_ROUTES.includes("/tiktok-subtitle-downloader"));
  assert.ok(STATIC_ROUTES.includes("/tiktok-translator"));
  assert.ok(FOOTER_GROWTH_LINKS.some((item) => item.href === "/tiktok-subtitle-downloader"));
  assert.ok(FOOTER_GROWTH_LINKS.some((item) => item.href === "/tiktok-translator"));
});

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const EXPORT_LOCK_CASES = [
  {
    file: "src/app/api/export/srt/route.ts",
    feature: "srt_export",
    encoder: "segmentsToSrt",
    contentType: "application/x-subrip",
  },
  {
    file: "src/app/api/export/vtt/route.ts",
    feature: "vtt_export",
    encoder: "segmentsToVtt",
    contentType: "text/vtt",
  },
] as const;

test("export endpoints reject free users with a structured upgrade response", () => {
  for (const { file, feature } of EXPORT_LOCK_CASES) {
    const source = readFileSync(path.join(repoRoot, file), "utf8");
    assert.match(source, new RegExp(`upgradeRequired\\("${feature}"`));
    assert.match(source, /code: "upgrade_required"/);
    assert.match(source, /upgradeUrl: "\/#pricing"/);
    assert.match(source, /status: 402/);
    assert.match(source, /"\$4\.99"/);
    assert.match(source, /"\$8\/month"/);
    assert.match(source, /"\$59\/year"/);
    assert.match(source, /"Buy 200 minutes"/);
    assert.match(source, /"Get Pro"/);
    assert.match(source, /"Save with annual"/);
    assert.match(source, /!isPro\(user\) && !creditAccess/);
    assert.match(source, /canAccessCreditJob/);
  }
});

test("paid export paths remain intact while the free tier is locked", () => {
  for (const { file, encoder, contentType } of EXPORT_LOCK_CASES) {
    const source = readFileSync(path.join(repoRoot, file), "utf8");
    assert.match(source, new RegExp(`${encoder}\\(segments\\)`));
    assert.match(source, new RegExp(`content-type": "${contentType}`));
    assert.match(source, /status: 200/);
    assert.match(source, /isPro\(user\)/);
  }
});

test("subtitle downloads route through the paid export API and never report success on rejection", () => {
  const source = readFileSync(
    path.join(repoRoot, "src/components/results/TranscriptBody.tsx"),
    "utf8",
  );
  assert.match(source, /\/api\/export\/\$\{format\}/);
  assert.match(source, /credentials: "include"/);
  assert.match(source, /status === 402/);
  assert.match(source, /outcome: "upgrade_required"/);
  assert.match(source, /outcome: "failed"/);
  assert.match(source, /export_upgrade_click/);
  assert.match(source, /\/#pricing/);
  // The client must not regenerate paid subtitle formats locally anymore.
  assert.doesNotMatch(source, /cuesToSrt|cuesToVtt/);
});

test("export gate honors an active credit pack and validates the credit job id", () => {
  for (const { file } of EXPORT_LOCK_CASES) {
    const source = readFileSync(path.join(repoRoot, file), "utf8");
    assert.match(source, /hasActiveCreditPack\(env, user\.id\)/);
    assert.match(source, /canAccessCreditJob\(env, user\.id, creditJobId\)/);
    assert.match(source, /typeof body\?\.creditJobId === "string"/);
  }
});

test("credit billing rounds partial minutes up and rejects unusable requests", () => {
  assert.equal(billableCreditMinutes(0), 0);
  assert.equal(billableCreditMinutes(-30), 0);
  assert.equal(billableCreditMinutes(Number.NaN), 0);
  assert.equal(billableCreditMinutes(60), 1);
  assert.equal(billableCreditMinutes(61), 2);
});

test("credit allocation spans grants in order and fails without full coverage", () => {
  const grants = [
    { id: "g1", remainingMinutes: 80 },
    { id: "g2", remainingMinutes: 200 },
  ];
  assert.deepEqual(planCreditAllocations(grants, 50), [
    { grantId: "g1", minutes: 50, expectedRemaining: 80 },
  ]);
  assert.deepEqual(planCreditAllocations(grants, 120), [
    { grantId: "g1", minutes: 80, expectedRemaining: 80 },
    { grantId: "g2", minutes: 40, expectedRemaining: 200 },
  ]);
  assert.equal(planCreditAllocations(grants, 281), null);
  assert.equal(planCreditAllocations(grants, 0), null);
  assert.equal(planCreditAllocations(grants, 1.5), null);
  assert.deepEqual(
    planCreditAllocations(
      [{ id: "g1", remainingMinutes: 0 }, { id: "g2", remainingMinutes: 10 }],
      10,
    ),
    [{ grantId: "g2", minutes: 10, expectedRemaining: 10 }],
  );
});

test("quota policy keeps the RapidAPI budget fail-open and cycle-aware", () => {
  const healthy = evaluateBudget(3000, 6000);
  assert.equal(healthy.ratio, 0.5);
  assert.equal(healthy.allowTikTokRapidApi, true);
  assert.equal(healthy.exhausted, false);
  assert.equal(evaluateBudget(5400, 6000).allowTikTokRapidApi, false);
  assert.equal(evaluateBudget(6000, 6000).exhausted, true);
  const degraded = evaluateBudget(0, 6000, true);
  assert.equal(degraded.degraded, true);
  assert.equal(degraded.exhausted, false);
  assert.equal(degraded.allowTikTokRapidApi, true);
});

test("billing period start clamps the RapidAPI cycle day across month boundaries", () => {
  assert.equal(billingPeriodStart(new Date(Date.UTC(2026, 11, 20)), 28), "2026-11-28");
  assert.equal(billingPeriodStart(new Date(Date.UTC(2026, 11, 28)), 28), "2026-12-28");
  assert.equal(billingPeriodStart(new Date(Date.UTC(2026, 0, 5)), 28), "2025-12-28");
  assert.equal(billingPeriodStart(new Date(Date.UTC(2026, 1, 15)), 31), "2026-01-28");
});

test("free quota rejections are structured, over-limit, and point at pricing", () => {
  const daily = freeDailyLimitOutcome(3);
  assert.equal(daily.ok, false);
  assert.equal(daily.status, 429);
  assert.equal(daily.reason, "free_daily_limit");
  assert.equal(daily.details.stage, "quota");
  assert.equal(daily.details.upgradeEligible, true);
  assert.match(daily.message, /all 3 free transcripts/);
  assert.match(daily.message, /\$4\.99/);
  const duration = freeDurationOutcome(300);
  assert.equal(duration.status, 400);
  assert.equal(duration.reason, "free_duration_limit");
  assert.equal(duration.details.stage, "duration_gate");
  assert.equal(duration.details.maxDurationSec, 300);
  assert.match(duration.message, /up to 5 minutes/);
  assert.equal(PRICING_ANCHOR, "/#pricing");
});

test("pending Creem checkout hints expire, pin the plan, and validate ids", () => {
  const now = Date.parse("2026-12-10T12:00:00.000Z");
  const hint = {
    version: 1 as const,
    createdAt: now - 60_000,
    checkoutId: "ch_9fA2bWcD",
    plan: "annual" as const,
  };
  assert.deepEqual(parsePendingCreemCheckout(JSON.stringify(hint), "annual", now), hint);
  assert.equal(parsePendingCreemCheckout(JSON.stringify(hint), "monthly", now), null);
  assert.equal(
    parsePendingCreemCheckout(JSON.stringify(hint), undefined, now + RECENT_CHECKOUT_TTL_MS + 1),
    null,
  );
  assert.equal(
    parsePendingCreemCheckout(JSON.stringify({ ...hint, createdAt: now + 1_000 }), undefined, now),
    null,
  );
  assert.equal(
    parsePendingCreemCheckout(JSON.stringify({ ...hint, checkoutId: "short" }), "annual", now),
    null,
  );
});

test("purchase reconciliation requires a server-confirmed matching plan", () => {
  assert.equal(
    isConfirmedPurchaseReconcile(true, { reconciled: true, reconciledPlan: "annual" }, "annual"),
    true,
  );
  assert.equal(
    isConfirmedPurchaseReconcile(true, { reconciled: true, reconciledPlan: "monthly" }, "annual"),
    false,
  );
  assert.equal(
    isConfirmedPurchaseReconcile(true, { reconciled: false, reconciledPlan: "annual" }, "annual"),
    false,
  );
  assert.equal(
    isConfirmedPurchaseReconcile(false, { reconciled: true, reconciledPlan: "annual" }, "annual"),
    false,
  );
  assert.equal(isConfirmedPurchaseReconcile(true, null, "annual"), false);
});

test("checkout departure markers expire within the same bounded window", () => {
  const now = Date.parse("2026-12-10T12:00:00.000Z");
  assert.equal(parseRecentCheckoutDeparture(String(now - 1_000), now), true);
  assert.equal(parseRecentCheckoutDeparture(String(now - RECENT_CHECKOUT_TTL_MS - 1), now), false);
  assert.equal(parseRecentCheckoutDeparture(String(now + 1_000), now), false);
  assert.equal(parseRecentCheckoutDeparture("not-a-timestamp", now), false);
});
