import { afterEach, expect, it, vi } from "vitest";
import type { AppEnv } from "./env";
import { issuePreview, readPreview } from "./media-ticket";

const env = { RATE_LIMIT_SECRET: "local-test-only" } as AppEnv;
const media = { platform: "instagram", mediaUrl: "https://example.org/media", durationSec: 30, provider: "rapidapi" } as const;
const source = "https://www.instagram.com/reel/Example/";
afterEach(() => { vi.useRealTimers(); });
it("previews are short-lived and bound to the same source and owner", async () => {
  vi.useFakeTimers();
  const ticket = await issuePreview(env, "one", "192.0.2.1", source, media);
  expect(ticket).toBeTruthy();
  expect(await readPreview(env, "one", "192.0.2.1", source, ticket)).toEqual(media);
  expect(await readPreview(env, "two", "192.0.2.1", source, ticket)).toBeUndefined();
  expect(await readPreview(env, "one", "192.0.2.1", source + "2", ticket)).toBeUndefined();
  vi.advanceTimersByTime(90001);
  expect(await readPreview(env, "one", "192.0.2.1", source, ticket)).toBeUndefined();
});
it("does not share guest previews across different IPs", async () => {
  const ticket = await issuePreview(env, undefined, "192.0.2.1", source, media);
  expect(await readPreview(env, undefined, "192.0.2.2", source, ticket)).toBeUndefined();
});
