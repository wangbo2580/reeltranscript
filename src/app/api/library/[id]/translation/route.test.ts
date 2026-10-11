import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: { id: "owner" } as { id: string } | null,
  changes: 1,
  prepare: vi.fn(),
  bind: vi.fn(),
  run: vi.fn(),
  first: vi.fn(),
  all: vi.fn(),
}));
vi.mock("@/server/auth", () => ({ currentUser: async () => mocks.user }));
vi.mock("@/server/env", () => ({ getEnv: () => ({ DB: { prepare: mocks.prepare } }) }));

import { DELETE, GET, PUT } from "./route";

const id = "11111111-1111-4111-8111-111111111111";
const params = { params: Promise.resolve({ id }) };
const draft = {
  targetLanguage: "Spanish",
  segments: [{ start: 0, end: 2, sourceText: "Hello", translatedText: "Hola" }],
};

beforeEach(() => {
  mocks.user = { id: "owner" };
  mocks.changes = 1;
  mocks.prepare.mockReset().mockReturnValue({ bind: mocks.bind });
  mocks.bind.mockReset().mockReturnValue({ run: mocks.run, first: mocks.first, all: mocks.all });
  mocks.run.mockReset().mockImplementation(async () => ({ meta: { changes: mocks.changes } }));
  mocks.first.mockReset().mockResolvedValue({ id });
  mocks.all.mockReset().mockResolvedValue({ results: [] });
});

describe("saved bilingual draft API", () => {
  it("requires authentication before touching D1", async () => {
    mocks.user = null;
    const response = await PUT(new Request("https://reeltranscript.com/api/library/x/translation", {
      method: "PUT", body: JSON.stringify(draft),
    }), params);
    expect(response.status).toBe(401);
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it("rejects invalid drafts before touching D1", async () => {
    const response = await PUT(new Request("https://reeltranscript.com/api/library/x/translation", {
      method: "PUT", body: JSON.stringify({ ...draft, targetLanguage: "Unsupported" }),
    }), params);
    expect(response.status).toBe(400);
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it("binds the owner and never reports a cross-account save as success", async () => {
    mocks.changes = 0;
    const response = await PUT(new Request("https://reeltranscript.com/api/library/x/translation", {
      method: "PUT", body: JSON.stringify(draft),
    }), params);
    expect(response.status).toBe(404);
    expect(mocks.prepare.mock.calls[0][0]).toContain("user_id = ?4");
    expect(mocks.bind).toHaveBeenCalledWith(id, "Spanish", expect.any(String), "owner");
  });

  it("deletes only an owned language draft", async () => {
    const response = await DELETE(new Request(
      `https://reeltranscript.com/api/library/${id}/translation?targetLanguage=Spanish`,
      { method: "DELETE" },
    ), params);
    expect(response.status).toBe(200);
    expect(mocks.prepare.mock.calls[0][0]).toContain("user_id = ?3");
    expect(mocks.bind).toHaveBeenCalledWith(id, "Spanish", "owner");
  });

  it("reads draft text only after verifying ownership", async () => {
    mocks.first.mockResolvedValueOnce(null);
    const response = await GET(new Request(`https://reeltranscript.com/api/library/${id}/translation`), params);
    expect(response.status).toBe(404);
    expect(mocks.prepare).toHaveBeenCalledTimes(1);
    expect(mocks.all).not.toHaveBeenCalled();
  });

  it("returns an owned saved draft for reopening and export", async () => {
    mocks.all.mockResolvedValueOnce({ results: [{
      target_language: "Spanish",
      segments_json: JSON.stringify(draft.segments),
      updated_at: "2026-10-11 00:00:00",
    }] });
    const response = await GET(new Request(`https://reeltranscript.com/api/library/${id}/translation`), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ drafts: [{
      targetLanguage: "Spanish",
      segments: draft.segments,
      updatedAt: "2026-10-11 00:00:00",
    }] });
    expect(mocks.prepare.mock.calls[0][0]).toContain("user_id = ?2");
    expect(mocks.bind).toHaveBeenNthCalledWith(1, id, "owner");
    expect(mocks.bind).toHaveBeenNthCalledWith(2, id);
  });
});
