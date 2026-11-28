import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "../src/app/sitemap";
import { BLOG_BODIES } from "../src/content/blog";
import { USE_CASES } from "../src/content/use-cases";
import { FUNNEL_TOOLS } from "../src/lib/funnel-tools";
import { STATIC_ROUTES } from "../src/lib/seo-pages";

test("the high-impression TikTok guide routes each acquisition intent to one owned page", () => {
  const guide = BLOG_BODIES["how-to-get-tiktok-transcript"];
  assert.ok(guide);
  assert.match(guide, /\[TikTok Transcript Generator\]\(\/\)/);
  assert.match(guide, /\[TikTok Subtitle Downloader\]\(\/tiktok-subtitle-downloader\)/);
  assert.match(guide, /\[TikTok Translator\]\(\/tiktok-translator\)/);
  assert.match(guide, /\[TikTok Script Extractor\]\(\/tiktok-script-extractor\)/);
});

test("the aggressive workflow batch publishes nine distinct, substantive use cases", () => {
  assert.equal(USE_CASES.length, 9);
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
    assert.equal(
      entry.lastModified,
      page.slug === "tiktok-transcript-for-ugc-agencies" ? "2026-09-18" : "2026-09-14",
    );
  }
});

test("the current eight-page attack batch is indexable and dated to its real release", () => {
  const entries = sitemap();
  const paths = [
    "/translate-tiktok-video-to-english",
    "/translate-tiktok-from-russian",
    "/tiktok-transcript-with-timestamps",
    "/tiktok-transcript-generator-alternatives",
    "/use-cases/tiktok-transcript-for-ugc-agencies",
    "/tools/remove-timestamps-from-transcript",
    "/tools/merge-srt-files",
    "/tools/srt-time-shifter",
  ];

  for (const path of paths) {
    const entry = entries.find((item) => item.url === `https://reeltranscript.com${path}`);
    assert.ok(entry, `missing sitemap entry for ${path}`);
    assert.equal(entry.lastModified, "2026-09-18");
  }
});

test("the three new utility pages solve distinct tasks and link into the product", () => {
  const slugs = [
    "remove-timestamps-from-transcript",
    "merge-srt-files",
    "srt-time-shifter",
  ];

  for (const slug of slugs) {
    const tool = FUNNEL_TOOLS.find((candidate) => candidate.slug === slug);
    assert.ok(tool, `missing tool definition for ${slug}`);
    assert.ok(tool.meta.description.length >= 100, `${slug} needs a useful search description`);
    assert.equal(tool.sections.length, 3, `${slug} needs three substantive content sections`);
    assert.ok(tool.faqs.length >= 3, `${slug} needs task-specific FAQs`);
    assert.ok(tool.relatedSlugs && tool.relatedSlugs.length >= 3, `${slug} needs contextual tool links`);
    assert.match(tool.bridge.ctaHref, /^\//, `${slug} bridge should stay inside the product`);
  }
});

test("the broad subtitle converter routes VTT-to-text intent to its dedicated working tool", () => {
  const converter = FUNNEL_TOOLS.find((candidate) => candidate.slug === "subtitle-converter");
  assert.ok(converter);
  assert.equal(converter.relatedSlugs?.[0], "vtt-to-txt");
  assert.ok(converter.relatedSlugs?.includes("srt-to-txt"));
  const entry = sitemap().find(
    (item) => item.url === "https://reeltranscript.com/tools/subtitle-converter",
  );
  assert.equal(entry?.lastModified, "2026-10-11");
});

test("the API demand-capture page is indexable without claiming the API is already live", () => {
  const apiEntry = sitemap().find(
    (item) => item.url === "https://reeltranscript.com/tiktok-transcript-api",
  );
  assert.ok(apiEntry);
  assert.equal(apiEntry.lastModified, "2026-09-28");
});

test("the sitemap sends truthful release dates for the current acquisition pages", () => {
  const entries = sitemap();
  const expectedDates = new Map([
    ["", "2026-10-20"],
    ["/tiktok-script-extractor", "2026-09-15"],
    ["/blog", "2026-10-11"],
    ["/blog/transcribe-tiktok-video", "2026-10-20"],
    ["/tools", "2026-10-11"],
    ["/tiktok-subtitle-downloader", "2026-10-11"],
    ["/tiktok-translator", "2026-09-03"],
    ["/blog/how-to-get-tiktok-transcript", "2026-10-20"],
  ]);

  for (const [path, expectedDate] of expectedDates) {
    const entry = entries.find((item) => item.url === `https://reeltranscript.com${path}`);
    assert.ok(entry, `missing sitemap entry for ${path || "/"}`);
    assert.equal(entry.lastModified, expectedDate);
  }
});

// Tool detail pages that render indexable content — mirrors INDEXED_TOOLS in
// src/app/tools/[tool]/page.tsx and LAUNCH_TOOLS in src/app/sitemap.ts.
const INDEXED_TOOL_SLUGS = [
  "srt-to-txt",
  "srt-to-vtt",
  "vtt-to-txt",
  "vtt-to-srt",
  "srt-to-word",
  "vtt-to-word",
  "srt-to-pdf",
  "vtt-to-pdf",
  "subtitle-converter",
  "srt-editor",
  "mp3-to-text",
  "audio-extractor",
  "video-to-mp3",
  "remove-timestamps-from-transcript",
  "merge-srt-files",
  "srt-time-shifter",
];

// Workspace, account, and admin routes carry noindex metadata in their page
// files, and /admin/feedback is an operations inbox. None of them may be
// submitted through the sitemap; /instagram-transcript-generator additionally
// sits behind the real-URL resolver success-rate gate documented on its page.
const NON_SITEMAP_ROUTES = [
  "/account",
  "/admin/feedback",
  "/batch",
  "/instagram-transcript-generator",
  "/library",
  "/pro/success",
];

test("every sitemap URL carries an ISO lastmod date", () => {
  const entries = sitemap();
  assert.ok(entries.length > 0);
  for (const entry of entries) {
    assert.ok(entry.url.startsWith("https://reeltranscript.com"), `unexpected origin: ${entry.url}`);
    assert.ok(entry.lastModified, `missing lastmod for ${entry.url}`);
    assert.match(String(entry.lastModified), /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("the sitemap route list matches the public page inventory with no invalid addresses", () => {
  const entries = sitemap();
  const paths = entries.map((entry) => new URL(entry.url).pathname);
  assert.equal(new Set(paths).size, paths.length, "a sitemap URL is duplicated");

  const expected = new Set<string>([
    ...STATIC_ROUTES,
    "/tools",
    ...INDEXED_TOOL_SLUGS.map((slug) => `/tools/${slug}`),
  ]);

  for (const path of expected) {
    assert.ok(paths.includes(path), `missing sitemap entry for ${path}`);
  }
  for (const path of paths) {
    assert.ok(expected.has(path), `sitemap lists an address outside the public inventory: ${path}`);
  }

  for (const slug of INDEXED_TOOL_SLUGS) {
    assert.ok(
      FUNNEL_TOOLS.some((tool) => tool.slug === slug),
      `sitemap lists /tools/${slug} but the route renders no such tool (404)`,
    );
  }
});

test("workspace, account, and admin routes stay outside the sitemap", () => {
  const paths = sitemap().map((entry) => new URL(entry.url).pathname);
  for (const path of NON_SITEMAP_ROUTES) {
    assert.ok(!paths.includes(path), `${path} is noindex or admin-only and must stay out of the sitemap`);
  }
  assert.ok(
    paths.every((path) => !path.startsWith("/admin")),
    "no /admin path may appear in the sitemap",
  );
});
