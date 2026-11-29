import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Clarity stays consent-gated and only loads for a valid project id", () => {
  const consent = source("src/components/CookieConsent.tsx");
  assert.match(consent, /process\.env\.NEXT_PUBLIC_CLARITY_ID/);
  assert.match(consent, /\[a-z0-9\]\{6,20\}/i);
  assert.match(consent, /consent === "accepted" && CLARITY_ID/);
  assert.match(consent, /https:\/\/www\.clarity\.ms\/tag/);
  // Accepting the banner must also send Clarity its consent signal (EEA/UK/CH).
  assert.match(consent, /window\.clarity\("consent", true\)/);
  assert.doesNotMatch(consent, /zl2ai7td6i/);
  // Cookieless analytics must never load the Clarity script unconditionally
  // (the file may still mention Clarity in comments).
  assert.doesNotMatch(source("src/components/Analytics.tsx"), /clarity\.ms/i);
});

test("CSP allows the Clarity tag, its SDK host, and its ingestion endpoints", () => {
  const config = source("next.config.ts");
  const scriptSrc = /script-src ([^`]*)/.exec(config)?.[1] ?? "";
  const connectSrc = /connect-src ([^"]*)/.exec(config)?.[1] ?? "";
  assert.match(scriptSrc, /https:\/\/\*\.clarity\.ms/);
  assert.match(connectSrc, /https:\/\/\*\.clarity\.ms/);
});

test("legal content discloses Microsoft Clarity as a consent-gated analytics cookie", () => {
  const legal = source("src/content/legal.ts");
  assert.match(legal, /Microsoft Clarity/);
  assert.match(legal, /enables GA4 and Clarity/);
});
