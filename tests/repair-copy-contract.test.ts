import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PRICING } from "../src/lib/site";
test("audit exports remain available on Free and are not labelled Pro-only", () => {
  const source = readFileSync(new URL("../src/components/sections/Features.tsx", import.meta.url), "utf8");
  assert.match(source, /title: "Client-ready Audit Export",\s+pro: false/);
  assert.match(source, /Free and Pro both export/);
  assert.ok(PRICING.find(plan => plan.id === "free")?.features.some(feature => feature.includes("Export an evidence CSV")));
});
