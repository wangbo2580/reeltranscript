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
