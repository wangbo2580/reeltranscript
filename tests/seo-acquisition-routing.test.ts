import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "../src/app/sitemap";
import { BLOG_BODIES } from "../src/content/blog";
import { USE_CASES } from "../src/content/use-cases";

test("the high-impression TikTok guide routes each acquisition intent to one owned page", () => {
  const guide = BLOG_BODIES["how-to-get-tiktok-transcript"];
  assert.ok(guide);
  assert.match(guide, /\[TikTok Transcript Generator\]\(\/\)/);
  assert.match(guide, /\[TikTok Subtitle Downloader\]\(\/tiktok-subtitle-downloader\)/);
  assert.match(guide, /\[TikTok Translator\]\(\/tiktok-translator\)/);
  assert.match(guide, /\[TikTok Script Extractor\]\(\/tiktok-script-extractor\)/);
});

test("the aggressive workflow batch publishes eight distinct, substantive use cases", () => {
  assert.equal(USE_CASES.length, 8);
  assert.equal(new Set(USE_CASES.map((page) => page.slug)).size, USE_CASES.length);
  assert.equal(new Set(USE_CASES.map((page) => page.title)).size, USE_CASES.length);

  const entries = sitemap();
  for (const page of USE_CASES) {
    assert.ok(page.intro.length >= 150, `${page.slug} needs a substantive unique introduction`);
    assert.ok(page.workflow.length >= 4, `${page.slug} needs a complete workflow`);
    assert.ok(page.outputs.length >= 4, `${page.slug} needs concrete outputs`);
    assert.ok(page.guardrail.length >= 120, `${page.slug} needs a useful risk boundary`);
    assert.ok(page.faqs.length >= 2, `${page.slug} needs task-specific FAQs`);
    const path = `/use-cases/${page.slug}`;
    const entry = entries.find((item) => item.url === `https://reeltranscript.com${path}`);
    assert.ok(entry, `missing sitemap entry for ${path}`);
    assert.equal(entry.lastModified, "2026-09-14");
  }
});

test("the API demand-capture page is indexable without claiming the API is already live", () => {
  const apiEntry = sitemap().find(
    (item) => item.url === "https://reeltranscript.com/tiktok-transcript-api",
  );
  assert.ok(apiEntry);
  assert.equal(apiEntry.lastModified, "2026-09-14");
});

test("the sitemap sends truthful release dates for the current acquisition pages", () => {
  const entries = sitemap();
  const expectedDates = new Map([
    ["", "2026-09-15"],
    ["/tiktok-script-extractor", "2026-09-15"],
    ["/blog", "2026-09-15"],
    ["/blog/transcribe-tiktok-video", "2026-09-15"],
    ["/tools", "2026-09-15"],
    ["/tiktok-subtitle-downloader", "2026-09-03"],
    ["/tiktok-translator", "2026-09-03"],
    ["/blog/how-to-get-tiktok-transcript", "2026-09-03"],
  ]);

  for (const [path, expectedDate] of expectedDates) {
    const entry = entries.find((item) => item.url === `https://reeltranscript.com${path}`);
    assert.ok(entry, `missing sitemap entry for ${path || "/"}`);
    assert.equal(entry.lastModified, expectedDate);
  }
});
