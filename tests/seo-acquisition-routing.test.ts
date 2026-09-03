import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "../src/app/sitemap";
import { BLOG_BODIES } from "../src/content/blog";

test("the high-impression TikTok guide routes each acquisition intent to one owned page", () => {
  const guide = BLOG_BODIES["how-to-get-tiktok-transcript"];
  assert.ok(guide);
  assert.match(guide, /\[TikTok Transcript Generator\]\(\/\)/);
  assert.match(guide, /\[TikTok Subtitle Downloader\]\(\/tiktok-subtitle-downloader\)/);
  assert.match(guide, /\[TikTok Translator\]\(\/tiktok-translator\)/);
  assert.match(guide, /\[TikTok Script Extractor\]\(\/tiktok-script-extractor\)/);
});

test("the sitemap sends truthful release dates for the current acquisition pages", () => {
  const entries = sitemap();
  for (const path of [
    "",
    "/tiktok-subtitle-downloader",
    "/tiktok-translator",
    "/blog/how-to-get-tiktok-transcript",
  ]) {
    const entry = entries.find((item) => item.url === `https://reeltranscript.com${path}`);
    assert.ok(entry, `missing sitemap entry for ${path || "/"}`);
    assert.equal(entry.lastModified, "2026-09-03");
  }
});
