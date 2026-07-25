import assert from "node:assert/strict";
import test from "node:test";
import {
  MediaResolveError,
  resolveTikTok,
  tikwmFailureKind,
} from "../src/server/media";

const sourceUrl = "https://www.tiktok.com/@creator/video/123";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("classifies TikWM rate limits separately from unavailable videos", () => {
  assert.equal(tikwmFailureKind({ code: -1, msg: "Free Api Limit: 1 request/second." }), "busy");
  assert.equal(tikwmFailureKind({ code: -1, msg: "Video not found" }), "unavailable");
  assert.equal(tikwmFailureKind({ code: 0, data: { play: "https://cdn.example/video.mp4" } }), null);
});

test("retries a busy TikWM response before returning media", async () => {
  let calls = 0;
  const result = await resolveTikTok(sourceUrl, {
    fetcher: async () => {
      calls += 1;
      if (calls < 3) {
        return jsonResponse({ code: -1, msg: "Free Api Limit: 1 request/second." });
      }
      return jsonResponse({
        code: 0,
        data: { play: "https://cdn.example/video.mp4", duration: 12 },
      });
    },
    sleep: async () => {},
  });

  assert.equal(calls, 3);
  assert.equal(result.mediaUrl, "https://cdn.example/video.mp4");
  assert.equal(result.durationSec, 12);
});

test("returns a retryable service error when TikWM remains busy", async () => {
  let calls = 0;
  await assert.rejects(
    resolveTikTok(sourceUrl, {
      fetcher: async () => {
        calls += 1;
        return jsonResponse({ code: -1, msg: "Too many requests" });
      },
      sleep: async () => {},
    }),
    (error: unknown) =>
      error instanceof MediaResolveError &&
      error.status === 503 &&
      error.message.includes("busy"),
  );
  assert.equal(calls, 3);
});

test("does not retry a definitive unavailable-video response", async () => {
  let calls = 0;
  await assert.rejects(
    resolveTikTok(sourceUrl, {
      fetcher: async () => {
        calls += 1;
        return jsonResponse({ code: -1, msg: "Video not found" });
      },
      sleep: async () => {},
    }),
    (error: unknown) =>
      error instanceof MediaResolveError &&
      error.status === 422 &&
      error.message.includes("opens publicly"),
  );
  assert.equal(calls, 1);
});
