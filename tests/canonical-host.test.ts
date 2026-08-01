import assert from "node:assert/strict";
import test from "node:test";
import { needsCanonicalRedirect } from "../src/lib/canonical-host";

test("canonical redirect covers apex HTTP and alternate hosts", () => {
  assert.equal(
    needsCanonicalRedirect({
      host: "reeltranscript.com",
      urlProtocol: "https:",
      cloudflareVisitor: '{"scheme":"http"}',
    }),
    true,
  );
  assert.equal(
    needsCanonicalRedirect({
      host: "www.reeltranscript.com",
      urlProtocol: "https:",
    }),
    true,
  );
});

test("canonical HTTPS and local development are not redirected", () => {
  assert.equal(
    needsCanonicalRedirect({
      host: "reeltranscript.com",
      urlProtocol: "https:",
      forwardedProtocol: "https",
    }),
    false,
  );
  assert.equal(
    needsCanonicalRedirect({ host: "localhost:3000", urlProtocol: "http:" }),
    false,
  );
});
