import assert from "node:assert/strict";
import test from "node:test";
import { parseSocialUrl } from "../src/lib/media-url";

test("accepts supported social-video hosts and subdomains", () => {
  assert.equal(parseSocialUrl("https://www.tiktok.com/@creator/video/123")?.platform, "tiktok");
  assert.equal(parseSocialUrl("https://www.instagram.com/reel/abc")?.platform, "instagram");
  assert.equal(parseSocialUrl("https://fb.watch/abc")?.platform, "facebook");
});

test("rejects lookalike and credential-bearing URLs", () => {
  assert.equal(parseSocialUrl("https://evil.example/?next=tiktok.com"), null);
  assert.equal(parseSocialUrl("https://tiktok.com.evil.example/video/1"), null);
  assert.equal(parseSocialUrl("https://user:pass@tiktok.com/video/1"), null);
  assert.equal(parseSocialUrl("javascript:alert(1)"), null);
});
