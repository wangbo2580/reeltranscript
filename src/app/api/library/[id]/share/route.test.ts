import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: { id: "owner" } as { id: string } | null,
  prepare: vi.fn(),
  bind: vi.fn(),
  run: vi.fn(),
  first: vi.fn(),
  all: vi.fn(),
}));
vi.mock("@/server/auth", () => ({ currentUser: async () => mocks.user }));
vi.mock("@/server/env", () => ({
  getEnv: () => ({
    APP_ORIGIN: "https://reeltranscript.com",
    DB: { prepare: mocks.prepare },
  }),
}));

import { DELETE, GET, POST } from "./route";

const id = "11111111-1111-4111-8111-111111111111";
const token = "a".repeat(32);
const itemUrl = `https://reeltranscript.com/api/library/${id}/share`;
const params = { params: Promise.resolve({ id }) };
const invalidParams = { params: Promise.resolve({ id: "not-a-uuid" }) };

beforeEach(() => {
  mocks.user = { id: "owner" };
  mocks.prepare.mockReset().mockReturnValue({ bind: mocks.bind });
  mocks.bind.mockReset().mockReturnValue({ run: mocks.run, first: mocks.first, all: mocks.all });
  mocks.run.mockReset().mockResolvedValue({ meta: { changes: 1 } });
  mocks.first.mockReset();
  mocks.all.mockReset();
});

describe("library read-only share API", () => {
  it("requires authentication before creating a share link", async () => {
    mocks.user = null;
    const response = await POST(new Request(itemUrl, { method: "POST" }), params);
    expect(response.status).toBe(401);
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it("rejects invalid library ids before touching D1", async () => {
    const response = await POST(new Request(itemUrl, { method: "POST" }), invalidParams);
    expect(response.status).toBe(400);
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it("never reads or creates a share for an item the caller does not own", async () => {
    mocks.first.mockResolvedValueOnce(null);
    const response = await POST(new Request(itemUrl, { method: "POST" }), params);
    expect(response.status).toBe(404);
    expect(mocks.prepare).toHaveBeenCalledTimes(1);
    expect(mocks.prepare.mock.calls[0][0]).toContain("user_id = ?2");
    expect(mocks.bind).toHaveBeenCalledWith(id, "owner");
  });

  it("mints an unguessable token and binds the owner when sharing", async () => {
    mocks.first.mockResolvedValueOnce({ id });
    mocks.first.mockResolvedValueOnce({ token });
    const response = await POST(new Request(itemUrl, { method: "POST" }), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      enabled: true,
      shareUrl: `https://reeltranscript.com/share/${token}`,
    });
    expect(mocks.bind).toHaveBeenNthCalledWith(
      2,
      expect.stringMatching(/^[0-9a-f]{32}$/),
      id,
      "owner",
    );
  });

  it("keeps the existing link instead of rotating tokens on re-share", async () => {
    mocks.first
      .mockResolvedValueOnce({ id })
      .mockResolvedValueOnce({ token })
      .mockResolvedValueOnce({ id })
      .mockResolvedValueOnce({ token });
    await POST(new Request(itemUrl, { method: "POST" }), params);
    expect(mocks.prepare.mock.calls[1][0]).toContain("DO NOTHING");
    const again = await POST(new Request(itemUrl, { method: "POST" }), params);
    expect(await again.json()).toEqual({
      enabled: true,
      shareUrl: `https://reeltranscript.com/share/${token}`,
    });
  });

  it("requires authentication before revoking a share", async () => {
    mocks.user = null;
    const response = await DELETE(new Request(itemUrl, { method: "DELETE" }), params);
    expect(response.status).toBe(401);
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it("revokes only the owner's share link", async () => {
    const response = await DELETE(new Request(itemUrl, { method: "DELETE" }), params);
    expect(response.status).toBe(200);
    expect(mocks.prepare.mock.calls[0][0]).toContain("owner_user_id = ?2");
    expect(mocks.bind).toHaveBeenCalledWith(id, "owner");
    expect(await response.json()).toEqual({ enabled: false });
  });

  it("stays idempotent when revoking an item that was never shared", async () => {
    mocks.run.mockResolvedValueOnce({ meta: { changes: 0 } });
    const response = await DELETE(new Request(itemUrl, { method: "DELETE" }), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ enabled: false });
  });

  it("requires authentication before reading share state", async () => {
    mocks.user = null;
    const response = await GET(new Request(itemUrl), params);
    expect(response.status).toBe(401);
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it("reads share state only after verifying ownership", async () => {
    mocks.first.mockResolvedValueOnce(null);
    const response = await GET(new Request(itemUrl), params);
    expect(response.status).toBe(404);
    expect(mocks.prepare).toHaveBeenCalledTimes(1);
  });

  it("reports the active share link to the owner", async () => {
    mocks.first.mockResolvedValueOnce({ id });
    mocks.first.mockResolvedValueOnce({ token });
    const response = await GET(new Request(itemUrl), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      enabled: true,
      shareUrl: `https://reeltranscript.com/share/${token}`,
    });
  });

  it("reports sharing as off when no share exists", async () => {
    mocks.first.mockResolvedValueOnce({ id });
    mocks.first.mockResolvedValueOnce(null);
    const response = await GET(new Request(itemUrl), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ enabled: false, shareUrl: null });
  });
});
