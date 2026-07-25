import { describe, expect, it } from "vitest";
import type { AppEnv } from "./env";
import {
  billableDurationSeconds,
  monthlyUsed,
  PRO_MONTHLY_LIMIT,
  PRO_MONTHLY_SECOND_LIMIT,
  refundProMonthly,
  releaseProDuration,
  reserveProDuration,
  reserveProMonthly,
} from "./usage";

type UsageRow = {
  count: number;
  durationSeconds: number;
};

function fakeEnv(): AppEnv {
  const rows = new Map<string, UsageRow>();
  const database = {
    prepare(sql: string) {
      return {
        bind(...values: Array<string | number>) {
          const userId = String(values[0]);
          const month = String(values[1]);
          const key = `${userId}:${month}`;
          return {
            async first<T>() {
              if (sql.includes("INSERT INTO user_usage")) {
                const limit = Number(values[2]);
                const row = rows.get(key) ?? { count: 0, durationSeconds: 0 };
                if (row.count >= limit) return null;
                row.count += 1;
                rows.set(key, row);
                return { count: row.count } as T;
              }
              if (sql.includes("duration_seconds + ?3 <= ?4")) {
                const seconds = Number(values[2]);
                const limit = Number(values[3]);
                const row = rows.get(key);
                if (!row || row.durationSeconds + seconds > limit) return null;
                row.durationSeconds += seconds;
                return { duration_seconds: row.durationSeconds } as T;
              }
              if (sql.includes("SELECT count, duration_seconds")) {
                const row = rows.get(key);
                return (row
                  ? { count: row.count, duration_seconds: row.durationSeconds }
                  : null) as T | null;
              }
              throw new Error(`Unexpected first() SQL: ${sql}`);
            },
            async run() {
              const row = rows.get(key);
              if (!row) return {} as D1Result;
              if (sql.includes("SET count = MAX")) {
                row.count = Math.max(0, row.count - 1);
                row.durationSeconds = Math.max(
                  0,
                  row.durationSeconds - Number(values[2]),
                );
                return {} as D1Result;
              }
              if (sql.includes("SET duration_seconds = MAX")) {
                row.durationSeconds = Math.max(
                  0,
                  row.durationSeconds - Number(values[2]),
                );
                return {} as D1Result;
              }
              throw new Error(`Unexpected run() SQL: ${sql}`);
            },
          };
        },
      };
    },
  };
  return { DB: database } as unknown as AppEnv;
}

describe("Pro usage policy", () => {
  it("rounds positive duration up to a whole billed second", () => {
    expect(billableDurationSeconds(0)).toBe(0);
    expect(billableDurationSeconds(Number.NaN)).toBe(0);
    expect(billableDurationSeconds(12.01)).toBe(13);
  });

  it("enforces the 300-job monthly limit atomically", async () => {
    const env = fakeEnv();
    for (let index = 0; index < PRO_MONTHLY_LIMIT; index += 1) {
      expect(await reserveProMonthly(env, "user-a")).not.toBeNull();
    }
    expect(await reserveProMonthly(env, "user-a")).toBeNull();
    expect((await monthlyUsed(env, "user-a")).count).toBe(PRO_MONTHLY_LIMIT);
  });

  it("enforces, releases, and refunds the monthly minute budget", async () => {
    const env = fakeEnv();
    const reservation = await reserveProMonthly(env, "user-b");
    expect(reservation).not.toBeNull();
    if (!reservation) return;

    expect(
      await reserveProDuration(
        env,
        "user-b",
        reservation,
        PRO_MONTHLY_SECOND_LIMIT,
      ),
    ).toBe(PRO_MONTHLY_SECOND_LIMIT);
    expect(await reserveProDuration(env, "user-b", reservation, 1)).toBeNull();

    await releaseProDuration(env, "user-b", reservation, 60);
    expect((await monthlyUsed(env, "user-b")).durationSeconds).toBe(
      PRO_MONTHLY_SECOND_LIMIT - 60,
    );

    await refundProMonthly(
      env,
      "user-b",
      reservation,
      PRO_MONTHLY_SECOND_LIMIT - 60,
    );
    expect(await monthlyUsed(env, "user-b")).toEqual({
      count: 0,
      durationSeconds: 0,
    });
  });
});
