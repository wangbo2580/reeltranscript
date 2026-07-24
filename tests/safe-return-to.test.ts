import assert from "node:assert/strict";
import test from "node:test";
import { safeReturnTo } from "../src/server/safe-return-to";

const ORIGIN = "https://reeltranscript.com";

test("keeps safe same-origin OAuth return targets", () => {
  assert.equal(safeReturnTo("/account?tab=billing#plan", ORIGIN), "/account?tab=billing#plan");
});

test("rejects absolute, protocol-relative, and backslash return targets", () => {
  assert.equal(safeReturnTo("https://evil.example", ORIGIN), "/");
  assert.equal(safeReturnTo("//evil.example/path", ORIGIN), "/");
  assert.equal(safeReturnTo("\\\\evil.example/path", ORIGIN), "/");
});
