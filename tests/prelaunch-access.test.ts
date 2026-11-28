import assert from "node:assert/strict";
import test from "node:test";
import type { NextRequest } from "next/server";
import { middleware } from "../src/middleware";
import {
  isPrelaunchOpenAccess,
  isPrelaunchUser,
  SESSION_COOKIE,
  type UserRow,
} from "../src/server/auth";
import type { AppEnv } from "../src/server/env";
import {
  signSession,
  verifySession,
  type SessionPayload,
} from "../src/server/session";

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

const GATE_SECRET = "test-session-secret";
const ADMIN_EMAIL = "admin@reeltranscript.com";

async function withAdminEnv<T>(
  run: () => Promise<T>,
  options: { adminEmails?: string | null } = {},
): Promise<T> {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    SESSION_SECRET: process.env.SESSION_SECRET,
    FEEDBACK_ADMIN_EMAILS: process.env.FEEDBACK_ADMIN_EMAILS,
  };
  process.env.NODE_ENV = "production";
  process.env.SESSION_SECRET = GATE_SECRET;
  if (options.adminEmails === null) {
    delete process.env.FEEDBACK_ADMIN_EMAILS;
  } else {
    process.env.FEEDBACK_ADMIN_EMAILS = options.adminEmails ?? ADMIN_EMAIL;
  }
  try {
    return await run();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

function adminSessionToken(
  overrides: Partial<SessionPayload> = {},
): Promise<string> {
  return signSession(
    {
      uid: "admin-user",
      email: ADMIN_EMAIL,
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) + 3600,
      ...overrides,
    },
    GATE_SECRET,
  );
}

function gateRequest(pathOrUrl: string, cookie?: string): Request {
  const url = pathOrUrl.startsWith("/")
    ? `https://reeltranscript.com${pathOrUrl}`
    : pathOrUrl;
  const headers: Record<string, string> = { host: "reeltranscript.com" };
  if (cookie) headers.cookie = cookie;
  return new Request(url, { headers });
}

test("pins the session cookie name the admin gate reads", () => {
  assert.equal(SESSION_COOKIE, "rt_session");
});

test("middleware returns a contentless 404 for unauthenticated /admin/feedback", async () => {
  await withAdminEnv(async () => {
    const response = await middleware(
      gateRequest("/admin/feedback") as unknown as NextRequest,
    );
    assert.equal(response.status, 404);
    const body = await response.text();
    assert.match(body, /not found/i);
    assert.ok(!body.includes("FeedbackInbox"));
    assert.equal(
      response.headers.get("x-robots-tag"),
      "noindex, nofollow, noarchive",
    );
  });
});

test("middleware rejects unauthenticated /api/admin/feedback requests", async () => {
  await withAdminEnv(async () => {
    const response = await middleware(
      gateRequest("/api/admin/feedback") as unknown as NextRequest,
    );
    assert.equal(response.status, 404);
  });
});

test("middleware rejects forged and expired session tokens", async () => {
  await withAdminEnv(async () => {
    const forged = await middleware(
      gateRequest(
        "/api/admin/feedback",
        "rt_session=forged.signature.value",
      ) as unknown as NextRequest,
    );
    assert.equal(forged.status, 404);

    const expiredToken = await adminSessionToken({
      exp: Math.floor(Date.now() / 1000) - 60,
    });
    const expired = await middleware(
      gateRequest(
        "/api/admin/feedback",
        `rt_session=${expiredToken}`,
      ) as unknown as NextRequest,
    );
    assert.equal(expired.status, 404);
  });
});

test("middleware rejects signed-in users outside the admin allowlist", async () => {
  await withAdminEnv(async () => {
    const token = await adminSessionToken({
      uid: "creator-user",
      email: "creator@example.com",
    });
    const response = await middleware(
      gateRequest("/admin/feedback", `rt_session=${token}`) as unknown as NextRequest,
    );
    assert.equal(response.status, 404);
  });
});

test("middleware rejects sessions without an admin email", async () => {
  await withAdminEnv(async () => {
    const token = await adminSessionToken({ email: null });
    const response = await middleware(
      gateRequest("/admin/feedback", `rt_session=${token}`) as unknown as NextRequest,
    );
    assert.equal(response.status, 404);
  });
});

test("middleware fails closed when FEEDBACK_ADMIN_EMAILS is missing", async () => {
  await withAdminEnv(
    async () => {
      const token = await adminSessionToken();
      const response = await middleware(
        gateRequest(
          "/api/admin/feedback",
          `rt_session=${token}`,
        ) as unknown as NextRequest,
      );
      assert.equal(response.status, 404);
    },
    { adminEmails: null },
  );
});

test("middleware still admits signed-in allowlisted admins", async () => {
  await withAdminEnv(async () => {
    const token = await adminSessionToken({
      email: "Admin@ReelTranscript.com",
    });
    const response = await middleware(
      gateRequest("/admin/feedback", `rt_session=${token}`) as unknown as NextRequest,
    );
    assert.notEqual(response.status, 404);
  });
});

test("middleware leaves public paths untouched without a session", async () => {
  await withAdminEnv(async () => {
    const response = await middleware(
      gateRequest("/") as unknown as NextRequest,
    );
    assert.notEqual(response.status, 404);
  });
});

test("middleware still redirects non-canonical hosts", async () => {
  await withAdminEnv(async () => {
    const response = await middleware(
      gateRequest("http://reeltranscript.com/tools") as unknown as NextRequest,
    );
    assert.equal(response.status, 308);
    assert.equal(
      response.headers.get("location"),
      "https://reeltranscript.com/tools",
    );
  });
});

test("session verification rejects tampered tokens and wrong secrets", async () => {
  const token = await signSession(
    {
      uid: "user-1",
      email: ADMIN_EMAIL,
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) + 600,
    },
    GATE_SECRET,
  );
  const [body, signature] = token.split(".");
  assert.ok(body && signature);
  const flipped = signature.endsWith("A")
    ? `${signature.slice(0, -1)}B`
    : `${signature}A`;
  assert.equal(await verifySession(`${body}.${flipped}`, GATE_SECRET), null);
  assert.equal(await verifySession(token, "wrong-secret"), null);
});
