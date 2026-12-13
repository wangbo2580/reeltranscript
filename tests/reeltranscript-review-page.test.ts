import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Children, createElement, Fragment, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReelTranscriptReviewPage, { metadata } from "../src/app/reeltranscript-review/page";
import sitemap from "../src/app/sitemap";
import { PRICE } from "../src/lib/site";
import { CREDIT_PACK_MINUTES } from "../src/server/credits";

const canonical = "https://reeltranscript.com/reeltranscript-review";

// Render the route's content and schema without the shared, auth-aware chrome.
const page = ReelTranscriptReviewPage();
const content = Children.toArray((page.props as { children: ReactNode }).children)
  .filter((child) => isValidElement(child) && typeof child.type === "string");
const html = renderToStaticMarkup(createElement(Fragment, null, ...content));
const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
const text = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, "");

 test("review has its own canonical, visible first-party disclosure, and tool links", () => {
  assert.equal(metadata.alternates?.canonical, canonical);
  assert.match(String(metadata.title), /^ReelTranscript Review:/);
  assert.match(metadata.description ?? "", /first-party ReelTranscript review/);
  assert.equal(sitemap().filter((entry) => entry.url === canonical).length, 1);
  assert.match(html, /<h1\b[^>]*>ReelTranscript Review<\/h1>/);
  assert.match(text, /Written by ReelTranscript, the maker of the tool\./);
  assert.match(text, /not an independent review or an accuracy benchmark/);
  for (const href of ["/#transcript-tool", "/tiktok-transcript", "/#upload", "/tiktok-subtitle-downloader", "/#pricing", "/terms"]) {
    assert.ok(html.includes(`href="${href}"`), `missing review link to ${href}`);
  }
});

 test("review distinguishes free limits, paid eligibility, and source and timing failures", () => {
  const config = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  const configuredNumber = (key: string) => {
    const match = config.match(new RegExp(`"${key}":\\s*"(\\d+)"`));
    assert.ok(match, `missing config value ${key}`);
    return Number(match[1]);
  };
  assert.ok(text.includes(`Up to ${configuredNumber("FREE_DAILY_LIMIT")} transcriptions per UTC day, with videos up to ${configuredNumber("FREE_MAX_DURATION_SEC") / 60} minutes each.`));
  assert.match(text, /Copy and TXT download are included\. No account or credit card is required to start\./);
  assert.ok(text.includes(`${PRICE.creditPack} one time for ${CREDIT_PACK_MINUTES} transcription minutes`));
  assert.ok(text.includes(`${PRICE.proMonthly}/month or ${PRICE.proAnnual}/year, automatically renewing unless canceled`));
  assert.match(text, /300 transcripts and 900 transcription minutes per month/);
  assert.match(text, /Private, deleted,\s+or restricted posts are not supported/);
  assert.match(text, /Some results have no timestamps/);
  assert.match(text, /free single-video SRT and VTT downloads when timed captions are available/);
  assert.match(text, /general transcript SRT\/VTT export API requires Pro or an eligible credit-funded\s+transcript/);
});

 test("review JSON-LD describes the visible page without ratings or review markup", () => {
  assert.equal(scripts.length, 1);
  assert.deepEqual(JSON.parse(scripts[0][1]), {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: canonical,
    name: "ReelTranscript Review",
    description: metadata.description,
    inLanguage: "en",
    about: { "@id": "https://reeltranscript.com/#software", name: "ReelTranscript" },
  });
  assert.ok(text.includes(metadata.description ?? ""));
});
