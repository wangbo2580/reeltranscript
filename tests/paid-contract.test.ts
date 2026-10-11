import assert from "node:assert/strict";
import test from "node:test";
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
