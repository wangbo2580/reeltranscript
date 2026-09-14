import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "../src/app/sitemap";
import { FUNNEL_TOOLS } from "../src/lib/funnel-tools";
import { cuesToPlainText, cuesToSrt, cuesToVtt, parseSubtitles } from "../src/lib/subtitles";

const SECOND_BATCH = [
  "srt-to-vtt",
  "vtt-to-txt",
  "srt-to-word",
  "vtt-to-word",
  "srt-to-pdf",
  "vtt-to-pdf",
  "subtitle-converter",
] as const;

const SAMPLE_SRT = `1
00:00:01,250 --> 00:00:03,500
First caption

2
00:00:04,000 --> 00:00:06,125
Second caption`;

test("subtitle conversion primitives preserve text and timing across SRT and WebVTT", () => {
  const cues = parseSubtitles(SAMPLE_SRT);
  assert.equal(cues.length, 2);
  assert.equal(cuesToPlainText(cues), "First caption\nSecond caption");

  const vtt = cuesToVtt(cues);
  assert.match(vtt, /^WEBVTT/);
  assert.match(vtt, /00:00:01\.250 --> 00:00:03\.500/);
  assert.deepEqual(parseSubtitles(vtt), cues);

  const srt = cuesToSrt(parseSubtitles(vtt));
  assert.match(srt, /00:00:04,000 --> 00:00:06,125/);
});
test("the second subtitle batch has seven distinct, substantive, indexable tools", () => {
  const routes = sitemap();
  const tools = SECOND_BATCH.map((slug) => FUNNEL_TOOLS.find((tool) => tool.slug === slug));

  assert.ok(tools.every(Boolean));
  assert.equal(new Set(tools.map((tool) => tool!.meta.title)).size, SECOND_BATCH.length);

  for (const tool of tools) {
    assert.ok(tool!.sections.length >= 3, `${tool!.slug} needs substantive sections`);
    assert.ok(tool!.faqs.length >= 2, `${tool!.slug} needs task-specific FAQs`);
    assert.ok(tool!.meta.description.length >= 120, `${tool!.slug} needs a useful description`);

    const entry = routes.find(
      (route) => route.url === `https://reeltranscript.com/tools/${tool!.slug}`,
    );
    assert.ok(entry, `${tool!.slug} is missing from the sitemap`);
    assert.equal(entry.lastModified, "2026-09-14");
  }
});
