import assert from "node:assert/strict";
import test from "node:test";
import { safeJsonLd } from "../src/lib/json-ld";

test("JSON-LD serialization cannot close its script element", () => {
  const serialized = safeJsonLd({ value: "</script><script>alert(1)</script>" });
  assert.equal(serialized.includes("</script>"), false);
  assert.equal(JSON.parse(serialized).value, "</script><script>alert(1)</script>");
});
