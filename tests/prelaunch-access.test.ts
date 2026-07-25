import assert from "node:assert/strict";
import test from "node:test";
import {
  isPrelaunchOpenAccess,
  isPrelaunchUser,
  type UserRow,
} from "../src/server/auth";
import type { AppEnv } from "../src/server/env";

function env(
  flag: string,
  origin = "https://reeltranscript.wbo861496.workers.dev",
): AppEnv {
  return {
    PRELAUNCH_OPEN_ACCESS: flag,
    APP_ORIGIN: origin,
  } as AppEnv;
}

const prelaunchUser: UserRow = {
  id: "prelaunch_123",
  google_sub: "prelaunch:123",
  email: null,
  name: "Prelaunch Pro Tester",
  plan: "pro",
  plan_kind: null,
  plan_expires_at: "2099-12-31T23:59:59.999Z",
};

test("opens access only on the exact configured Workers.dev host", () => {
  assert.equal(
    isPrelaunchOpenAccess(
      new Request("https://reeltranscript.wbo861496.workers.dev/api/auth/me"),
      env("true"),
    ),
    true,
  );
  assert.equal(
    isPrelaunchOpenAccess(
      new Request("https://reeltranscript.com/api/auth/me"),
      env("true"),
    ),
    false,
  );
  assert.equal(
    isPrelaunchOpenAccess(
      new Request("https://other-account.workers.dev/api/auth/me"),
      env("true"),
    ),
    false,
  );
});

test("fails closed when the flag is disabled or APP_ORIGIN is a custom domain", () => {
  const request = new Request(
    "https://reeltranscript.wbo861496.workers.dev/api/auth/me",
  );
  assert.equal(isPrelaunchOpenAccess(request, env("false")), false);
  assert.equal(
    isPrelaunchOpenAccess(request, env("true", "https://reeltranscript.com")),
    false,
  );
});

test("identifies only synthetic prelaunch users", () => {
  assert.equal(isPrelaunchUser(prelaunchUser), true);
  assert.equal(
    isPrelaunchUser({
      ...prelaunchUser,
      id: "real-user",
      google_sub: "google-oauth-subject",
    }),
    false,
  );
});
