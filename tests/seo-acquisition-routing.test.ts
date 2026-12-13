import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import { BLOG_BODIES } from "../src/content/blog";
import { USE_CASES } from "../src/content/use-cases";
import { FUNNEL_TOOLS } from "../src/lib/funnel-tools";
import { BLOG_POSTS, STATIC_ROUTES } from "../src/lib/seo-pages";
import { SEARCH_INTENTS } from "../src/lib/search-intents";
import { toolJsonLd } from "../src/lib/tool-json-ld";

// 2026-12-06 on-page batch: titles were shortened to fit 60 characters with the
// " | ReelTranscript" suffix, six tools gained task-specific FAQs, and the
// Instagram page was released to the index. Every URL whose own title,
// description, FAQ/schema, or body changed in that batch carries this date.
const ONPAGE_BATCH_DATE = "2026-12-06";

// Sitemap coverage constants (kept in sync with src/app/sitemap.ts). /batch
// and /library are nav-linked public product pages with no per-page release
// metadata, so the sitemap dates them to the latest release traceable in this
// repository (the 2026-12-15 Russian guide launch). The legal pages date to
// the site's first published content.
const APP_PAGES_DATE = "2026-12-15";
const LEGAL_PAGES_DATE = "2026-06-16";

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
    // All nine titles were rewritten in the 2026-12-06 batch.
    assert.equal(entry.lastModified, ONPAGE_BATCH_DATE);
  }
});

test("the current eight-page attack batch is indexable and dated to its real release", () => {
  const entries = sitemap();
  const expectedDates = new Map([
    ["/translate-tiktok-video-to-english", ONPAGE_BATCH_DATE],
    ["/translate-tiktok-from-russian", ONPAGE_BATCH_DATE],
    ["/tiktok-transcript-with-timestamps", ONPAGE_BATCH_DATE],
    ["/tiktok-transcript-generator-alternatives", ONPAGE_BATCH_DATE],
    ["/use-cases/tiktok-transcript-for-ugc-agencies", ONPAGE_BATCH_DATE],
    ["/tools/remove-timestamps-from-transcript", ONPAGE_BATCH_DATE],
    ["/tools/merge-srt-files", ONPAGE_BATCH_DATE],
    // srt-time-shifter kept its title but gained the HowTo node in the same batch.
    ["/tools/srt-time-shifter", ONPAGE_BATCH_DATE],
  ]);

  for (const [path, expectedDate] of expectedDates) {
    const entry = entries.find((item) => item.url === `https://reeltranscript.com${path}`);
    assert.ok(entry, `missing sitemap entry for ${path}`);
    assert.equal(entry.lastModified, expectedDate);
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
  assert.equal(entry?.lastModified, ONPAGE_BATCH_DATE);
});

test("the API demand-capture page is indexable without claiming the API is already live", () => {
  const apiEntry = sitemap().find(
    (item) => item.url === "https://reeltranscript.com/tiktok-transcript-api",
  );
  assert.ok(apiEntry);
  assert.equal(apiEntry.lastModified, ONPAGE_BATCH_DATE);
});

test("the sitemap sends truthful release dates for the current acquisition pages", () => {
  const entries = sitemap();
  const expectedDates = new Map([
    ["", ONPAGE_BATCH_DATE],
    ["/tiktok-script-extractor", ONPAGE_BATCH_DATE],
    ["/blog", ONPAGE_BATCH_DATE],
    ["/blog/transcribe-tiktok-video", "2026-10-20"],
    ["/tools", "2026-10-11"],
    ["/tiktok-subtitle-downloader", ONPAGE_BATCH_DATE],
    ["/tiktok-translator", ONPAGE_BATCH_DATE],
    ["/blog/how-to-get-tiktok-transcript", ONPAGE_BATCH_DATE],
  ]);

  for (const [path, expectedDate] of expectedDates) {
    const entry = entries.find((item) => item.url === `https://reeltranscript.com${path}`);
    assert.ok(entry, `missing sitemap entry for ${path || "/"}`);
    assert.equal(entry.lastModified, expectedDate);
  }
});

test("the Instagram page is released to the index after its 2026-12-06 functional review", () => {
  // Source contract: the page must not quietly return to noindex. A rollback is
  // a deliberate edit here plus the log entry in operations/logs/operations-log.md.
  const source = readFileSync(
    new URL("../src/app/instagram-transcript-generator/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /robots:\s*\{\s*index:\s*true,\s*follow:\s*true\s*\}/);
  assert.doesNotMatch(source, /robots:\s*\{\s*index:\s*false/);

  const entry = sitemap().find(
    (item) => item.url === "https://reeltranscript.com/instagram-transcript-generator",
  );
  assert.ok(entry, "the released Instagram page must be in the sitemap");
  assert.equal(entry.lastModified, ONPAGE_BATCH_DATE);
  assert.equal(entry.priority, 0.9);
});

test("every indexable page title fits 60 characters with the brand suffix", () => {
  const suffix = " | ReelTranscript";
  const titles = [
    ...FUNNEL_TOOLS.map((tool) => tool.meta.title),
    ...USE_CASES.map((page) => page.title),
    ...BLOG_POSTS.map((post) => post.title),
    ...Object.values(SEARCH_INTENTS).map((intent) => intent.title),
  ];
  for (const title of titles) {
    assert.ok(
      title.length + suffix.length <= 60,
      `title too long (${title.length + suffix.length}): ${title}`,
    );
  }
});

test("every rendered tool page ships JSON-LD that mirrors its visible blocks", () => {
  // extract-audio-from-video is a disabled duplicate slug (not rendered, not in the sitemap).
  const tools = FUNNEL_TOOLS.filter((tool) => tool.slug !== "extract-audio-from-video");
  assert.equal(tools.length, 16);

  for (const tool of tools) {
    const graph = toolJsonLd({
      slug: tool.slug,
      h1: tool.hero.h1,
      h1Accent: tool.hero.h1Accent,
      steps: tool.steps,
      faqs: tool.faqs,
    })["@graph"];
    assert.deepEqual(
      graph.map((node) => node["@type"]),
      ["SoftwareApplication", "BreadcrumbList", "HowTo", "FAQPage"],
      tool.slug,
    );
    assert.equal(graph[0].url, `https://reeltranscript.com/tools/${tool.slug}`);
    // The HowTo node must say exactly what the visible How It Works sidebar says.
    assert.equal(graph[2].step.length, tool.steps.length);
    assert.deepEqual(
      graph[2].step.map((step: { name: string; text: string; position: number }) => [step.position, step.name, step.text]),
      tool.steps.map((step) => [Number(step.n), step.t, step.d]),
    );
    assert.equal(graph[3].mainEntity.length, tool.faqs.length);
  }
});

// Full public route inventory behind https://reeltranscript.com: every page
// rendered from src/app that a crawler may index — STATIC_ROUTES from
// src/lib/seo-pages.ts, plus the tools hub with its 16 funnel tools, the
// translator guide, and the nav-linked /batch and /library product pages.
const EXPECTED_SITEMAP_PATHS = [
  "",
  "/tiktok-subtitle-downloader",
  "/tiktok-translator",
  "/translate-tiktok-video-to-english",
  "/translate-tiktok-from-russian",
  "/tiktok-transcript-with-timestamps",
  "/tiktok-transcript-generator-alternatives",
  "/instagram-transcript-generator",
  "/tiktok-script-extractor",
  "/tiktok-transcript-api",
  "/tiktok-transcript-generator",
  "/tiktok-video-transcript-generator",
  "/tiktok-script-generator",
  "/tiktok-transcript-extractor",
  "/tiktok-video-to-text-converter",
  "/tiktok-transcript",
  "/reeltranscript-review",
  "/use-cases",
  "/use-cases/tiktok-video-to-text",
  "/use-cases/tiktok-transcript-for-chatgpt",
  "/use-cases/tiktok-competitor-analysis",
  "/use-cases/tiktok-ad-transcript",
  "/use-cases/tiktok-hook-analysis",
  "/use-cases/tiktok-content-repurposing",
  "/use-cases/batch-tiktok-transcription",
  "/use-cases/tiktok-transcript-for-ugc-agencies",
  "/use-cases/tiktok-transcript-for-research",
  "/blog",
  "/blog/how-to-get-tiktok-transcript",
  "/blog/instagram-reel-to-text",
  "/blog/transcribe-tiktok-video",
  "/privacy",
  "/terms",
  "/refund",
  "/cookie-policy",
  "/disclaimer",
  "/dmca",
  "/batch",
  "/library",
  "/reeltranscript",
  "/guides/real-tiktok-transcript",
  "/guides/reel-transcript",
  "/guides/translate-tiktok-from-russian",
  "/tools",
  "/tools/srt-to-txt",
  "/tools/srt-to-vtt",
  "/tools/vtt-to-txt",
  "/tools/vtt-to-srt",
  "/tools/srt-to-word",
  "/tools/vtt-to-word",
  "/tools/srt-to-pdf",
  "/tools/vtt-to-pdf",
  "/tools/subtitle-converter",
  "/tools/srt-editor",
  "/tools/mp3-to-text",
  "/tools/audio-extractor",
  "/tools/video-to-mp3",
  "/tools/remove-timestamps-from-transcript",
  "/tools/merge-srt-files",
  "/tools/srt-time-shifter",
];

test("the new acquisition URLs have separate static registrations and contextual inbound links", () => {
  const config = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  const redirectConfig = config.slice(config.indexOf("async redirects()"));
  const redirectSources = new Set([...redirectConfig.matchAll(/source: "([^"]+)"/g)].map((match) => match[1]));
  const entries = sitemap();
  const acquisitionLinks = [
    [SEARCH_INTENTS.tiktokTranscript.owner, [
      "/tiktok-transcript-generator", "/tiktok-video-transcript-generator", "/tiktok-video-to-text-converter",
    ]],
    [SEARCH_INTENTS.reelTranscriptReview.owner, [
      "/reeltranscript", "/tiktok-transcript-generator-alternatives", "/tiktok-transcript-generator",
    ]],
  ] as const;

  for (const [target, sources] of acquisitionLinks) {
    assert.ok(!redirectSources.has(target), `${target} is a redirect source`);
    assert.equal(STATIC_ROUTES.filter((route) => route === target).length, 1);
    assert.equal(entries.filter((entry) => new URL(entry.url).pathname === target).length, 1);
    assert.ok(new Set(sources).size >= 3, `${target} needs at least three source pages`);
    for (const source of sources) {
      const page = readFileSync(new URL(`../src/app${source}/page.tsx`, import.meta.url), "utf8");
      assert.ok(
        [...page.matchAll(/<p(?:\s[^>]*)?>[\s\S]*?<\/p>/g)].some(([paragraph]) =>
          paragraph.includes(`<Link href="${target}"`),
        ),
        `${source} must link to ${target} in a body paragraph`,
      );
    }
  }
});

test("subtitle downloader metadata states the free offer and real export formats", () => {
  const intent = SEARCH_INTENTS.subtitleDownloader;
  for (const copy of [intent.title, intent.description]) {
    for (const term of [/\bfree\b/i, /\bSRT\b/, /\bVTT\b/]) assert.match(copy, term);
    assert.doesNotMatch(copy, /unlimited/i);
  }
  assert.match(intent.description, /up to 3 short videos a day/i);
  assert.match(intent.description, /when timestamps are available/i);
  const page = readFileSync(new URL("../src/app/tiktok-subtitle-downloader/page.tsx", import.meta.url), "utf8");
  assert.match(page, /\{ owner: PATH, title, description \} = SEARCH_INTENTS\.subtitleDownloader/);
  assert.match(page, /export const metadata: Metadata = \{\s*title,\s*description,/);
});

// Addresses that must never appear in the sitemap: workspace and payment-return
// pages carrying noindex metadata, the protected admin path, the disabled
// duplicate tool slug, and redirect-only sources from next.config.ts.
const FORBIDDEN_SITEMAP_PATHS = [
  "/account",
  "/pro/success",
  "/admin/feedback",
  "/tools/extract-audio-from-video",
  "/tiktok-to-text",
  "/tiktok-audio-to-text",
  "/tiktok-transcript-for-creators",
  "/tiktok-transcript-for-research",
  "/blog/tiktok-script-extractor",
  "/instagram",
  "/reel-transcript",
  "/transcribe-instagram-video",
  "/facebook",
  "/compare/reeltranscript-vs-tokscript",
];

test("the sitemap covers the full public route inventory exactly once", () => {
  const entries = sitemap();
  const actual = entries.map((entry) => entry.url);
  const expected = EXPECTED_SITEMAP_PATHS.map((path) => `https://reeltranscript.com${path}`);

  assert.deepEqual([...actual].sort(), [...expected].sort());
  assert.equal(new Set(actual).size, actual.length, "the sitemap contains duplicate URLs");
  for (const url of actual) {
    assert.ok(url.startsWith("https://reeltranscript.com"), `unexpected origin: ${url}`);
  }
});

test("every sitemap URL carries a parseable calendar-date lastmod", () => {
  for (const entry of sitemap()) {
    assert.ok(
      typeof entry.lastModified === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry.lastModified),
      `missing or malformed lastModified for ${entry.url}`,
    );
    assert.ok(
      !Number.isNaN(new Date(`${entry.lastModified}T00:00:00Z`).getTime()),
      `unparseable lastModified for ${entry.url}`,
    );
  }
});

test("noindex, workspace, admin, and redirect-only addresses stay out of the sitemap", () => {
  const urls = new Set(sitemap().map((entry) => entry.url));
  for (const path of FORBIDDEN_SITEMAP_PATHS) {
    assert.ok(!urls.has(`https://reeltranscript.com${path}`), `${path} must not be in the sitemap`);
  }
});

test("the nav-linked /batch and /library pages joined the sitemap with traceable dates", () => {
  const entries = sitemap();
  for (const path of ["/batch", "/library"]) {
    const entry = entries.find((item) => item.url === `https://reeltranscript.com${path}`);
    assert.ok(entry, `missing sitemap entry for ${path}`);
    assert.equal(entry.lastModified, APP_PAGES_DATE);
    assert.equal(entry.priority, 0.5);
  }
});

test("the legal pages carry lastmod dates for the first time", () => {
  const entries = sitemap();
  for (const path of ["/privacy", "/terms", "/refund", "/cookie-policy", "/disclaimer", "/dmca"]) {
    const entry = entries.find((item) => item.url === `https://reeltranscript.com${path}`);
    assert.ok(entry, `missing sitemap entry for ${path}`);
    assert.equal(entry.lastModified, LEGAL_PAGES_DATE);
  }
});

test("robots.ts stays consistent with the sitemap it advertises", () => {
  const routes = robots();
  const rule = Array.isArray(routes.rules) ? routes.rules[0] : routes.rules;
  assert.ok(rule, "robots.ts must define crawl rules");
  assert.equal(routes.sitemap, "https://reeltranscript.com/sitemap.xml");

  const disallowList = Array.isArray(rule.disallow)
    ? rule.disallow
    : rule.disallow
      ? [rule.disallow]
      : [];
  const disallowed = disallowList.map((prefix) => prefix.replace(/\/+$/, ""));
  for (const entry of sitemap()) {
    const path = entry.url.slice("https://reeltranscript.com".length) || "/";
    for (const prefix of disallowed) {
      assert.ok(
        !path.startsWith(prefix),
        `${path} is both sitemap-listed and disallowed by robots.txt`,
      );
    }
  }
});
