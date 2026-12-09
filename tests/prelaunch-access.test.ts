import assert from "node:assert/strict";
import test from "node:test";
import { adminFeedbackGate } from "../src/middleware";
import {
  isPrelaunchOpenAccess,
  isPrelaunchUser,
  type UserRow,
} from "../src/server/auth";
import type { AppEnv } from "../src/server/env";
import { signSession } from "../src/server/session";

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

/**
 * /admin/feedback access gate (src/middleware.ts).
 *
 * The gate mirrors signedInUser() in src/server/auth.ts: only a session that
 * verifies against SESSION_SECRET, does not belong to the anonymous prelaunch
 * user, and carries an email on the FEEDBACK_ADMIN_EMAILS allowlist may pass.
 * The middleware turns every "block" into a 404 (noindex) response for both
 * /admin/feedback and /api/admin/feedback, so unauthenticated visitors cannot
 * read the feedback inbox.
 */
const GATE_SECRET = "unit-test-session-secret";
const GATE_ADMIN_EMAILS = [
  "admin@reeltranscript.com",
  "owner@reeltranscript.com",
];

async function gateSessionToken(options: {
  uid?: string;
  email: string | null;
  secret?: string;
  expired?: boolean;
}): Promise<string> {
  const nowSeconds = Math.floor(Date.now() / 1000);
  return signSession(
    {
      uid: options.uid ?? "user_real_account",
      email: options.email,
      plan: "pro",
      exp: options.expired ? nowSeconds - 120 : nowSeconds + 3_600,
    },
    options.secret ?? GATE_SECRET,
  );
}

function gateInput(input: {
  pathname: string;
  sessionToken: string | null;
  sessionSecret?: string | null;
  adminEmails?: string[];
}): Parameters<typeof adminFeedbackGate>[0] {
  return {
    pathname: input.pathname,
    sessionToken: input.sessionToken,
    sessionSecret: input.sessionSecret ?? GATE_SECRET,
    adminEmails: input.adminEmails ?? GATE_ADMIN_EMAILS,
  };
}

test("blocks unsigned requests to the admin feedback page and API", async () => {
  for (const pathname of [
    "/admin/feedback",
    "/admin/feedback/",
    "/api/admin/feedback",
    "/api/admin/feedback/1234",
  ]) {
    assert.deepEqual(
      await adminFeedbackGate(gateInput({ pathname, sessionToken: null })),
      { action: "block" },
    );
  }
});

test("fails closed when SESSION_SECRET is not configured", async () => {
  for (const pathname of ["/admin/feedback", "/api/admin/feedback"]) {
    assert.deepEqual(
      await adminFeedbackGate(
        gateInput({ pathname, sessionToken: null, sessionSecret: null }),
      ),
      { action: "block" },
    );
  }
});

test("rejects forged, wrong-secret, and expired sessions", async () => {
  const userToken = await gateSessionToken({ email: "creator@example.com" });

  const tamperedToken =
    userToken.slice(0, -1) + (userToken.endsWith("x") ? "y" : "x");
  assert.deepEqual(
    await adminFeedbackGate(
      gateInput({
        pathname: "/admin/feedback",
        sessionToken: tamperedToken,
        adminEmails: ["creator@example.com"],
      }),
    ),
    { action: "block" },
  );

  const wrongSecretToken = await gateSessionToken({
    email: "creator@example.com",
    secret: "not-the-session-secret",
  });
  assert.deepEqual(
    await adminFeedbackGate(
      gateInput({
        pathname: "/api/admin/feedback",
        sessionToken: wrongSecretToken,
        adminEmails: ["creator@example.com"],
      }),
    ),
    { action: "block" },
  );

  const expiredToken = await gateSessionToken({
    email: "creator@example.com",
    expired: true,
  });
  assert.deepEqual(
    await adminFeedbackGate(
      gateInput({
        pathname: "/admin/feedback",
        sessionToken: expiredToken,
        adminEmails: ["creator@example.com"],
      }),
    ),
    { action: "block" },
  );
});

test("rejects signed-in accounts that are not on the admin allowlist", async () => {
  const userToken = await gateSessionToken({ email: "creator@example.com" });
  for (const pathname of ["/admin/feedback", "/api/admin/feedback"]) {
    assert.deepEqual(
      await adminFeedbackGate(gateInput({ pathname, sessionToken: userToken })),
      { action: "block" },
    );
  }
  // Empty FEEDBACK_ADMIN_EMAILS — fail closed even for a valid session.
  assert.deepEqual(
    await adminFeedbackGate(
      gateInput({
        pathname: "/admin/feedback",
        sessionToken: userToken,
        adminEmails: [],
      }),
    ),
    { action: "block" },
  );
});

test("rejects the anonymous prelaunch user and sessions without an email", async () => {
  const prelaunchToken = await gateSessionToken({
    uid: "prelaunch_abcdef123456",
    email: null,
  });
  for (const pathname of ["/admin/feedback", "/api/admin/feedback"]) {
    assert.deepEqual(
      await adminFeedbackGate(
        gateInput({ pathname, sessionToken: prelaunchToken }),
      ),
      { action: "block" },
    );
  }

  const noEmailToken = await gateSessionToken({
    uid: "user_without_email",
    email: null,
  });
  assert.deepEqual(
    await adminFeedbackGate(
      gateInput({
        pathname: "/api/admin/feedback",
        sessionToken: noEmailToken,
      }),
    ),
    { action: "block" },
  );
});

test("admits a signed-in allowlisted admin via case-insensitive email match", async () => {
  const adminToken = await gateSessionToken({
    uid: "user_admin",
    email: "Admin@ReelTranscript.com",
  });
  for (const pathname of ["/admin/feedback", "/api/admin/feedback"]) {
    assert.deepEqual(
      await adminFeedbackGate(gateInput({ pathname, sessionToken: adminToken })),
      { action: "next" },
    );
  }
});

test("leaves public paths, including /api/feedback, ungated", async () => {
  assert.deepEqual(
    await adminFeedbackGate(
      gateInput({
        pathname: "/",
        sessionToken: null,
        sessionSecret: null,
        adminEmails: [],
      }),
    ),
    { action: "next" },
  );
  for (const pathname of ["/library", "/api/feedback"]) {
    assert.deepEqual(
      await adminFeedbackGate(gateInput({ pathname, sessionToken: null })),
      { action: "next" },
    );
  }
});
