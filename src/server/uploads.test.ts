import { describe, it, expect, vi } from "vitest";
import type { AppEnv } from "./env";
import { cleanupExpiredUploads, isLiveUpload, removeUpload } from "./uploads";

function uploads() {
  const rows = new Map([["clip", true]]);
  const remove = vi.fn(async (key: string) => void key);
  const env = {
    UPLOADS: { delete: remove },
    DB: {
      prepare: (sql: string) => ({
        bind: (key: string | number) => ({
          run: async () => {
            if (sql.startsWith("UPDATE upload_objects SET expires_at = CURRENT_TIMESTAMP")) {
              if (rows.has(String(key))) rows.set(String(key), false);
            } else if (sql.startsWith("DELETE FROM upload_objects")) {
              rows.delete(String(key));
            } else throw new Error("Unexpected upload operation");
          },
          first: async () => rows.get(String(key)) ? { live: 1 } : null,
          all: async () => ({
            results: [...rows].filter(([, live]) => !live)
              .slice(0, Number(key)).map(([object_key]) => ({ object_key })),
          }),
        }),
      }),
    },
  } as unknown as AppEnv;
  return { env, remove, rows };
}

describe("temporary file deletion", () => {
  it("revokes read access on storage failure and retries at the next cleanup", async () => {
    const { env, remove, rows } = uploads();
    remove.mockRejectedValueOnce(new Error("storage unavailable"));
    await removeUpload(env, "clip");
    expect(rows.has("clip")).toBe(true);
    expect(await isLiveUpload(env, "clip")).toBe(false);
    await cleanupExpiredUploads(env);
    expect(remove).toHaveBeenCalledTimes(2);
    expect(rows.size).toBe(0);
  });

  it("continues removing other expired objects when one delete fails", async () => {
    const { env, remove, rows } = uploads();
    rows.set("clip", false);
    rows.set("other", false);
    remove.mockRejectedValueOnce(new Error("storage unavailable"));
    await cleanupExpiredUploads(env);
    expect([...rows]).toEqual([["clip", false]]);
    expect(remove).toHaveBeenCalledWith("other");
  });
});
