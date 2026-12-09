import assert from "node:assert/strict";
import test from "node:test";
import { adminFeedbackGate } from "../src/middleware";
import { parseFeedbackInput } from "../src/server/feedback";
import { signSession } from "../src/server/session";

test("feedback accepts a structured positive result without free-form text", () => {
  const parsed = parseFeedbackInput({
    category: "transcript_quality",
    sentiment: 1,
    reason: "saved_time",
    context: {
      source: "transcript_result",
      pagePath: "/tiktok-script-extractor?checkout_id=secret",
      workflowMode: "single",
      platform: "tiktok",
    },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.context.pagePath, "/tiktok-script-extractor");
  assert.equal(parsed.value.message, null);
});

test("feedback rejects arbitrary categories and invalid email", () => {
  assert.equal(
    parseFeedbackInput({ category: "admin", message: "hello", context: {} }).ok,
    false,
  );
  assert.equal(
    parseFeedbackInput({
      category: "bug",
      message: "The result panel stayed empty.",
      email: "not-an-email",
      context: { source: "global_button" },
    }).ok,
    false,
  );
});

test("feedback keeps only allowlisted bounded context", () => {
  const parsed = parseFeedbackInput({
    category: "bug",
    message: "The page stopped responding.",
    context: {
      source: "unknown-client-value",
      pagePath: "https://attacker.invalid/private?token=secret",
      workflowMode: "made-up",
      platform: "other",
      transcript: "must not be stored",
    },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.value.context, {
    source: "global_button",
    pagePath: "/",
    workflowMode: "site",
    platform: "unknown",
    locale: null,
    viewport: null,
  });
});

test("feature requests retain product-discovery signals and explicit follow-up consent", () => {
  const parsed = parseFeedbackInput({
    category: "service_request",
    message: "Send a searchable weekly brief to my content team.",
    usageFrequency: "weekly",
    valueSignal: "would_pay",
    followUpConsent: true,
    email: "creator@example.com",
    context: { source: "global_button", workflowMode: "site" },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.usageFrequency, "weekly");
  assert.equal(parsed.value.valueSignal, "would_pay");
  assert.equal(parsed.value.followUpConsent, true);
  assert.equal(parsed.value.email, "creator@example.com");
});

test("reply email is discarded without follow-up consent", () => {
  const parsed = parseFeedbackInput({
    category: "product_idea",
    message: "I need speaker labels.",
    email: "private@example.com",
    context: { source: "global_button" },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.email, null);
});

test("signed-in account email can be selected without sending an address from the browser", () => {
  const parsed = parseFeedbackInput({
    category: "product_idea",
    message: "I need reusable transcript templates.",
    followUpConsent: true,
    useAccountEmail: true,
    context: { source: "global_button" },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.email, null);
  assert.equal(parsed.value.useAccountEmail, true);
});

test("account email cannot be selected without follow-up consent", () => {
  assert.equal(
    parseFeedbackInput({
      category: "product_idea",
      message: "I need reusable transcript templates.",
      useAccountEmail: true,
      context: { source: "global_button" },
    }).ok,
    false,
  );
});

test("cancellation feedback accepts a structured reason without requiring free-form text", () => {
  const parsed = parseFeedbackInput({
    category: "account_or_billing",
    sentiment: -1,
    reason: "not_using_enough",
    followUpConsent: true,
    useAccountEmail: true,
    context: {
      source: "account",
      pagePath: "/account?checkout_id=private",
      workflowMode: "account",
      platform: "unknown",
    },
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.reason, "not_using_enough");
  assert.equal(parsed.value.context.pagePath, "/account");
  assert.equal(parsed.value.message, null);
  assert.equal(parsed.value.useAccountEmail, true);
});

const ADMIN_GATE_SECRET = "test-session-secret";
const ADMIN_EMAILS = ["admin@reeltranscript.com"];

function gateSession(input: { uid?: string; email?: string | null } = {}): Promise<string> {
  return signSession(
    {
      uid: input.uid ?? "user_admin",
      email: input.email ?? "admin@reeltranscript.com",
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    ADMIN_GATE_SECRET,
  );
}

test("admin gate blocks anonymous and forged sessions on the admin feedback paths", async () => {
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/admin/feedback",
      sessionToken: null,
      sessionSecret: ADMIN_GATE_SECRET,
      adminEmails: ADMIN_EMAILS,
    }),
    { action: "block" },
  );
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/api/admin/feedback",
      sessionToken: "forged.token.value",
      sessionSecret: ADMIN_GATE_SECRET,
      adminEmails: ADMIN_EMAILS,
    }),
    { action: "block" },
  );
});

test("admin gate blocks access when the session secret or allowlist is not configured", async () => {
  const token = await gateSession();
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/admin/feedback",
      sessionToken: token,
      sessionSecret: undefined,
      adminEmails: ADMIN_EMAILS,
    }),
    { action: "block" },
  );
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/api/admin/feedback",
      sessionToken: token,
      sessionSecret: ADMIN_GATE_SECRET,
      adminEmails: [],
    }),
    { action: "block" },
  );
});

test("admin gate blocks signed-in non-admin and prelaunch sessions", async () => {
  const creator = await gateSession({ uid: "user_creator", email: "creator@example.com" });
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/admin/feedback",
      sessionToken: creator,
      sessionSecret: ADMIN_GATE_SECRET,
      adminEmails: ADMIN_EMAILS,
    }),
    { action: "block" },
  );
  const prelaunch = await gateSession({ uid: "prelaunch_abcdef", email: null });
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/api/admin/feedback",
      sessionToken: prelaunch,
      sessionSecret: ADMIN_GATE_SECRET,
      adminEmails: ADMIN_EMAILS,
    }),
    { action: "block" },
  );
});

test("admin gate passes an allowlisted admin session through for page and api", async () => {
  const token = await gateSession({ email: "Admin@ReelTranscript.com" });
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/admin/feedback",
      sessionToken: token,
      sessionSecret: ADMIN_GATE_SECRET,
      adminEmails: ADMIN_EMAILS,
    }),
    { action: "next" },
  );
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/api/admin/feedback",
      sessionToken: token,
      sessionSecret: ADMIN_GATE_SECRET,
      adminEmails: ADMIN_EMAILS,
    }),
    { action: "next" },
  );
});

test("admin gate ignores public paths including the feedback submit endpoint", async () => {
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/api/feedback",
      sessionToken: null,
      sessionSecret: ADMIN_GATE_SECRET,
      adminEmails: ADMIN_EMAILS,
    }),
    { action: "next" },
  );
  assert.deepEqual(
    await adminFeedbackGate({
      pathname: "/",
      sessionToken: null,
      sessionSecret: null,
      adminEmails: [],
    }),
    { action: "next" },
  );
});
