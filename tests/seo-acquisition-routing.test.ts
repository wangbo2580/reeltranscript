import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import sitemap from "../src/app/sitemap";
import { BLOG_BODIES } from "../src/content/blog";
import { USE_CASES } from "../src/content/use-cases";
import { FUNNEL_TOOLS } from "../src/lib/funnel-tools";
import { BLOG_POSTS } from "../src/lib/seo-pages";
import { SEARCH_INTENTS } from "../src/lib/search-intents";
import { toolJsonLd } from "../src/lib/tool-json-ld";

// 2026-12-06 on-page batch: titles were shortened to fit 60 characters with the
// " | ReelTranscript" suffix, six tools gained task-specific FAQs, and the
// Instagram page was released to the index. Every URL whose own title,
// description, FAQ/schema, or body changed in that batch carries this date.
const ONPAGE_BATCH_DATE = "2026-12-06";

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
