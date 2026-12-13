import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AppRouterContext,
  type AppRouterInstance,
} from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import TikTokTranscriptPage, { metadata } from "@/app/tiktok-transcript/page";
import GeneratorPage, { metadata as generatorMetadata } from "@/app/tiktok-transcript-generator/page";
import VideoGeneratorPage, { metadata as videoGeneratorMetadata } from "@/app/tiktok-video-transcript-generator/page";
import VideoToTextPage from "@/app/tiktok-video-to-text-converter/page";
import sitemap from "@/app/sitemap";
import { SEARCH_INTENTS } from "@/lib/search-intents";
import { SITE } from "@/lib/site";

const PATH = "/tiktok-transcript";
const CANONICAL = `${SITE.url}${PATH}`;

// Provide the Next navigation contexts used by the real client components.
// Server rendering leaves effects, usage requests and paid workflows inactive.
function renderPage(Page: typeof TikTokTranscriptPage, pathname: string) {
  const html = renderToStaticMarkup(
    createElement(
      AppRouterContext.Provider,
      { value: {} as AppRouterInstance },
      createElement(PathnameContext.Provider, { value: pathname }, createElement(Page)),
    ),
  );
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main, `${pathname} must render a main landmark`);
  return { html, main };
}

function paragraphs(html: string) {
  return [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) =>
    match[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(),
  );
}

test("the transcript reader owns its indexable URL and distinct search metadata", () => {
  const intent = SEARCH_INTENTS.tiktokTranscript;
  assert.equal(intent.owner, PATH);
  assert.equal(metadata.title, intent.title);
  assert.equal(metadata.description, intent.description);
  assert.equal(metadata.alternates?.canonical, CANONICAL);
  assert.deepEqual(metadata.robots, { index: true, follow: true });
  assert.equal(metadata.openGraph?.url, CANONICAL);
  assert.equal(metadata.openGraph?.description, metadata.description);
  assert.equal(metadata.twitter?.description, metadata.description);
  assert.match(String(metadata.title), /TikTok Transcript.*Read.*Copy/);
  assert.match(String(metadata.description), /public TikTok link.*TXT/i);
  for (const other of [generatorMetadata, videoGeneratorMetadata]) {
    assert.notEqual(metadata.title, other.title);
    assert.notEqual(metadata.description, other.description);
    assert.notEqual(metadata.alternates?.canonical, other.alternates?.canonical);
  }
  assert.equal(sitemap().filter((entry) => entry.url === CANONICAL).length, 1);
});

test("the first section renders the working compact URL form before any reading guide", () => {
  const { main } = renderPage(TikTokTranscriptPage, PATH);
  const hero = main.match(/^<section\b[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(hero, "the first main section must contain the tool");
  assert.equal((main.match(/<h1\b/g) ?? []).length, 1);
  assert.match(hero, /<h1\b[^>]*>TikTok Transcript<\/h1>/);
  assert.match(hero, /Paste a public TikTok video link/);
  assert.equal((main.match(/id="transcript-tool"/g) ?? []).length, 1);
  const form = hero.match(/<form\b[^>]*id="transcript-tool"[^>]*>[\s\S]*?<\/form>/)?.[0];
  assert.ok(form, "the shared transcription form must be present on initial render");
  assert.match(form, /<label\b[^>]*for="seo-video-url"/);
  assert.match(form, /<input\b[^>]*id="seo-video-url"[^>]*type="url"/);
  assert.match(form, /aria-label="Video URL"/);
  assert.match(form, /placeholder="https:\/\/www\.tiktok\.com\/@creator\/video\//);
  assert.match(form, /<button\b[^>]*type="submit"[^>]*>Transcribe Now — Free<\/button>/);
  assert.doesNotMatch(form, /\sdisabled(?:=|\s|>)|<a\b|<select\b/);
  assert.doesNotMatch(hero, /<h2\b|<article\b|<figure\b|class="[^"]*\bhidden\s+(?:sm|md|lg):block/);
  assert.ok(main.indexOf("transcript-tool") < main.indexOf("reading-title"));
  assert.match(hero, /up to 3 transcripts a day, 5 minutes per video/);
});

test("the reader teaches passage selection rather than duplicating generator or export copy", () => {
  const { main } = renderPage(TikTokTranscriptPage, PATH);
  const article = main.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1];
  assert.ok(article);
  assert.match(article, /Find and copy a passage in context/);
  assert.match(article, /Edit &amp; search/);
  assert.match(article, /match count/);
  assert.match(article, /Replay the original video/);
  assert.match(article, /Copy TXT/);
  assert.match(article, /Download \.txt/);
  assert.match(article, /Fictional museum video/);
  assert.match(article, /<mark\b[^>]*>Visitors can use the side entrance from nine\. On Sundays, it stays closed\.<\/mark>/);
  assert.match(article, /Keep the quote separate from your notes/);
  const readerParagraphs = paragraphs(article).filter((text) => text.length > 80);
  assert.ok(readerParagraphs.length >= 5, "the reader needs substantive, original guidance");

  for (const [Page, path] of [
    [GeneratorPage, SEARCH_INTENTS.generatorWorkflow.owner],
    [VideoGeneratorPage, SEARCH_INTENTS.videoTranscriptGenerator.owner],
  ] as const) {
    const sibling = renderPage(Page, path).main;
    assert.doesNotMatch(sibling, /<h1\b[^>]*>TikTok Transcript<\/h1>/);
    assert.doesNotMatch(sibling, /Fictional museum video/);
    const existing = new Set(paragraphs(sibling));
    for (const paragraph of readerParagraphs) {
      assert.ok(!existing.has(paragraph), `reader repeats a paragraph from ${path}`);
    }
  }
});

test("FAQ and application JSON-LD describe the visible reader and its actual free allowance", () => {
  const { html, main } = renderPage(TikTokTranscriptPage, PATH);
  const script = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  const graph = JSON.parse(script)["@graph"];
  const app = graph.find((node: { "@type": string }) => node["@type"] === "SoftwareApplication");
  const faq = graph.find((node: { "@type": string }) => node["@type"] === "FAQPage");
  assert.equal(app.url, CANONICAL);
  assert.equal(app.description, metadata.description);
  assert.equal(app.offers.price, "0");
  assert.ok(main.includes(app.offers.description));
  assert.equal(faq["@id"], `${CANONICAL}#faq`);
  const visibleFaq = main.match(/<section id="faq"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(visibleFaq);
  assert.ok(faq.mainEntity.length >= 4);
  assert.equal(faq.mainEntity.length, (visibleFaq.match(/<h3\b/g) ?? []).length);
  for (const question of faq.mainEntity) {
    assert.equal(question["@type"], "Question");
    assert.equal(question.acceptedAnswer["@type"], "Answer");
    assert.ok(visibleFaq.includes(renderToStaticMarkup(question.name)));
    assert.ok(visibleFaq.includes(renderToStaticMarkup(question.acceptedAnswer.text)));
  }
});

test("related workflows and three existing acquisition pages expose crawlable body links", () => {
  const { main } = renderPage(TikTokTranscriptPage, PATH);
  const related = main.match(/<nav aria-labelledby="related-title"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(related);
  for (const intent of [
    SEARCH_INTENTS.generatorWorkflow,
    SEARCH_INTENTS.timestampedTranscript,
    SEARCH_INTENTS.subtitleDownloader,
    SEARCH_INTENTS.videoToText,
  ]) {
    assert.ok(related.includes(`href="${intent.owner}"`), `missing link to ${intent.owner}`);
    assert.ok(related.includes(intent.label));
  }
  assert.match(related, /minute pack or Pro/);

  for (const [Page, path] of [
    [GeneratorPage, SEARCH_INTENTS.generatorWorkflow.owner],
    [VideoGeneratorPage, SEARCH_INTENTS.videoTranscriptGenerator.owner],
    [VideoToTextPage, SEARCH_INTENTS.videoToText.owner],
  ] as const) {
    const source = renderPage(Page, path).main;
    const bodyLinks = [...source.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)];
    assert.ok(
      bodyLinks.some((match) => /<a\b[^>]*href="\/tiktok-transcript"[^>]*>/.test(match[1])),
      `${path} must link to the reader from a body paragraph`,
    );
  }
});
