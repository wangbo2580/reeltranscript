import assert from "node:assert/strict";
import test from "node:test";
import {
  parseRecentCheckoutDeparture,
  RECENT_CHECKOUT_TTL_MS,
} from "../src/lib/checkout-session";

test("accepts only a recent checkout departure timestamp", () => {
  const now = Date.now();
  assert.equal(parseRecentCheckoutDeparture(String(now - 1_000), now), true);
  assert.equal(parseRecentCheckoutDeparture(String(now + 1), now), false);
  assert.equal(
    parseRecentCheckoutDeparture(String(now - RECENT_CHECKOUT_TTL_MS - 1), now),
    false,
  );
  assert.equal(parseRecentCheckoutDeparture("not-a-time", now), false);
});
