import assert from "node:assert/strict";
import test from "node:test";
import {
  MediaResolveError,
  resolveMediaUrl,
  resolveTikTok,
  tikwmFailureKind,
} from "../src/server/media";
import type { AppEnv } from "../src/server/env";

const sourceUrl = "https://www.tiktok.com/@creator/video/123";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function resolverEnv(): AppEnv {
  return {
    RAPIDAPI_KEY: "test-key",
    DB: {
      prepare: () => ({
        bind: () => ({ run: async () => undefined }),
      }),
    },
  } as unknown as AppEnv;
}

const healthyRapidApiBudget = async () => ({
  used: 94,
  quota: 6000,
  ratio: 94 / 6000,
  allowTikTokRapidApi: true,
  exhausted: false,
  degraded: false,
});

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
  assert.equal(result.mediaKind, "video");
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
      error.reason === "resolver_rate_limited" &&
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
      error.reason === "source_unavailable" &&
      error.message.includes("opens publicly"),
  );
  assert.equal(calls, 1);
});

test("uses the reliable RapidAPI route first while the TikTok budget is healthy", async () => {
  const calls: string[] = [];
  const result = await resolveMediaUrl(resolverEnv(), sourceUrl, {
    rapidApiBudget: healthyRapidApiBudget,
    resolveViaRapidApi: async () => {
      calls.push("rapidapi");
      return {
        mediaUrl: "https://cdn.example/rapid.mp4",
        platform: "tiktok",
        provider: "rapidapi",
        durationSec: 21,
      };
    },
    resolveTikTok: async () => {
      calls.push("tikwm");
      throw new Error("TikWM should not run after a successful primary resolve");
    },
  });

  assert.deepEqual(calls, ["rapidapi"]);
  assert.equal(result.provider, "rapidapi");
});

test("falls back to TikWM when the RapidAPI primary route is temporarily unavailable", async () => {
  const calls: string[] = [];
  const result = await resolveMediaUrl(resolverEnv(), sourceUrl, {
    rapidApiBudget: healthyRapidApiBudget,
    resolveViaRapidApi: async () => {
      calls.push("rapidapi");
      throw new MediaResolveError("RapidAPI busy", 503);
    },
    resolveTikTok: async () => {
      calls.push("tikwm");
      return {
        mediaUrl: "https://cdn.example/tikwm.mp4",
        platform: "tiktok",
        provider: "tikwm",
        durationSec: 20,
      };
    },
  });

  assert.deepEqual(calls, ["rapidapi", "tikwm"]);
  assert.equal(result.provider, "tikwm");
});

test("protects the shared quota by using TikWM alone after the shed threshold", async () => {
  const calls: string[] = [];
  const result = await resolveMediaUrl(resolverEnv(), sourceUrl, {
    rapidApiBudget: async () => ({
      used: 4800,
      quota: 6000,
      ratio: 0.8,
      allowTikTokRapidApi: false,
      exhausted: false,
      degraded: false,
    }),
    resolveViaRapidApi: async () => {
      calls.push("rapidapi");
      throw new Error("RapidAPI should be shed at the protection threshold");
    },
    resolveTikTok: async () => {
      calls.push("tikwm");
      return {
        mediaUrl: "https://cdn.example/tikwm-only.mp4",
        platform: "tiktok",
        provider: "tikwm",
      };
    },
  });

  assert.deepEqual(calls, ["tikwm"]);
  assert.equal(result.provider, "tikwm");
});

test("returns a definitive source error when both TikTok routes fail differently", async () => {
  await assert.rejects(
    resolveMediaUrl(resolverEnv(), sourceUrl, {
      rapidApiBudget: healthyRapidApiBudget,
      resolveViaRapidApi: async () => {
        throw new MediaResolveError("RapidAPI busy", 503);
      },
      resolveTikTok: async () => {
        throw new MediaResolveError("Video not public", 422);
      },
    }),
    (error: unknown) =>
      error instanceof MediaResolveError &&
      error.status === 422 &&
      error.message === "Video not public",
  );
});
