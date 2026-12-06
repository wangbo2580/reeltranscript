import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "../src/app/sitemap";
import { FUNNEL_TOOLS } from "../src/lib/funnel-tools";
import {
  cuesToPlainText,
  cuesToSrt,
  cuesToVtt,
  mergeCueTracks,
  parseSubtitles,
  shiftCues,
  stripTranscriptTimestamps,
} from "../src/lib/subtitles";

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

test("subtitle workflow primitives clean, merge, and shift without corrupting cues", () => {
  const cues = parseSubtitles(SAMPLE_SRT);
  assert.equal(stripTranscriptTimestamps("[00:01] First line\n00:05 - Second line"), "First line\nSecond line");
  assert.equal(stripTranscriptTimestamps(SAMPLE_SRT), "First caption\nSecond caption");
  assert.equal(
    stripTranscriptTimestamps("The answer is\n42\nKeep this numeric line"),
    "The answer is\n42\nKeep this numeric line",
  );
  assert.equal(
    stripTranscriptTimestamps(
      "[00:03] First line\n00:07 - Second line\n00:00:10,000 --> 00:00:12,000\nThird line",
    ),
    "First line\nSecond line\nThird line",
  );

  const appended = mergeCueTracks([cues, cues], "append", 500);
  assert.equal(appended.length, 4);
  assert.equal(appended[0].startMs, cues[0].startMs);
  assert.equal(appended[1].endMs, cues[1].endMs);
  assert.equal(appended[2].startMs, appended[1].endMs + 500);
  assert.deepEqual(appended.map((cue) => cue.index), [1, 2, 3, 4]);

  const interleaved = mergeCueTracks([cues, shiftCues(cues, 500)], "interleave");
  assert.equal(interleaved.length, 4);
  assert.ok(interleaved.every((cue, index) => cue.index === index + 1));

  const shifted = shiftCues(cues, -5000);
  assert.equal(shifted[0].startMs, 0);
  assert.equal(shifted[0].endMs - shifted[0].startMs, cues[0].endMs - cues[0].startMs);
});
test("the second subtitle batch has seven distinct, substantive, indexable tools", () => {
  const routes = sitemap();
  const tools = SECOND_BATCH.map((slug) => FUNNEL_TOOLS.find((tool) => tool.slug === slug));
  // 2026-12-06 on-page batch: titles of all seven tools were shortened to fit
  // 60 characters with the brand suffix, and srt-to-vtt, vtt-to-srt, srt-to-txt,
  // and subtitle-converter also gained task-specific FAQs.
  const ONPAGE_BATCH_DATE = "2026-12-06";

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
    // vtt-to-word was not touched by the batch and keeps its original release date.
    assert.equal(entry.lastModified, tool!.slug === "vtt-to-word" ? "2026-09-14" : ONPAGE_BATCH_DATE);
  }
});
