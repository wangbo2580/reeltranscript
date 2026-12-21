import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import type { AppEnv } from "./env";
import { operationKey, receiptStatus, runOnce } from "./receipts";
import { estimate, resetAt } from "./allowance";
import { canAccessCreditJob, claimCreditTranslation, consumeCreditReservation, getCreditSummary,
  releaseCreditReservation, reserveCreditMinutes } from "./credits";
import { GET, POST } from "@/app/api/library/route";
import { PATCH } from "@/app/api/library/[id]/route";

let db: DatabaseSync;
let env: AppEnv;
vi.mock("./env", () => ({ getEnv: () => env }));
vi.mock("./auth", () => ({ currentUser: async () => ({ id: "u" }), isPro: () => false }));

function setup() {
  db = new DatabaseSync(":memory:");
  const files = readdirSync("migrations").filter(f => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (f.startsWith("0015_")) {
      db.exec("INSERT INTO users(id,google_sub) VALUES ('u','local')");
      db.exec("INSERT INTO saved_transcripts(id,user_id,source_url,platform,transcript) VALUES ('old','u','https://www.tiktok.com/1','tiktok','Legacy')");
    }
    db.exec(readFileSync("migrations/" + f, "utf8"));
  }
  function prepare(sql: string) {
    const stmt = db.prepare(sql);
    let args: Record<string, SQLInputValue> = {};
    return {
      bind(...values: SQLInputValue[]) {
        args = Object.fromEntries(values.map((v,i) => ["?" + (i+1), v]));
        return this;
      },
      first: () => stmt.get(args) ?? null,
      all: () => ({ results: stmt.all(args) }),
      run: () => ({ meta: stmt.run(args) }),
    };
  }
  function batch(statements: ReturnType<typeof prepare>[]) {
    db.exec("BEGIN");
    try {
      const out = statements.map(s => s.run());
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  }
  env = { DB: { prepare, batch }, RATE_LIMIT_SECRET: "test-only" } as unknown as AppEnv;
}
afterEach(() => { if (db?.isOpen) db.close(); });

it("migrates saved items and preserves originals across untimed edits at the free cap", async () => {
  setup();
  const api = "https://reeltranscript.com/api/library";
  const save = (i: number) => POST(new Request(api, { method: "POST", body: JSON.stringify({
    sourceUrl: "https://www.tiktok.com/" + i, title: "Keep", transcript: "Hello",
    timestamps: [{ start: 0, end: 1, text: "Hello" }],
  }) }));
  const { id } = await (await save(2)).json();
  const patch = await PATCH(new Request(api, { method: "PATCH", body: JSON.stringify({ transcript: "New" }) }),
    { params: Promise.resolve({ id }) });
  expect(patch.status).toBe(200);
  const result = JSON.stringify(await (await GET(new Request(api))).json());
  expect(result).toContain('"originalTranscript":"Legacy"');
  expect(result).toContain('"originalTranscript":"Hello"');
  expect(result).toContain('"timestamps":[]');
  expect(result).toContain('"title":"Keep"');
  for (let i=3; i<=20; i++) expect((await save(i)).status).toBe(201);
  expect((await save(21)).status).toBe(403);
  expect((await save(20)).status).toBe(200);
});
it("one concurrent request wins, different accounts cannot inspect it, ambiguous retries never recharge", async () => {
  setup();
  const key = await operationKey(env, "user", "ip", "one");
  const other = await operationKey(env, "other", "ip", "one");
  const run = vi.fn(async () => Response.json({ creditJobId: "job", transcript: "private" }));
  const responses = await Promise.all([runOnce(env,key,run), runOnce(env,key,run)]);
  expect(responses.map(r => r.status).sort()).toEqual([200,409]);
  expect((await receiptStatus(env,other)).status).toBe(404);
  expect(await (await receiptStatus(env,key)).json()).toEqual({ state: "completed", creditJobId: "job" });
  expect((await runOnce(env,key,run)).status).toBe(409);
  expect(run).toHaveBeenCalledTimes(1);
  await expect(runOnce(env,other,async () => { throw new Error("lost"); })).rejects.toThrow();
  expect(await (await runOnce(env,other,run)).json()).toMatchObject({ state: "processing" });
  expect(run).toHaveBeenCalledTimes(1);
});
it("refunds failed holds, retains export and a single translation at zero balance, respects revocation", async () => {
  setup();
  db.exec("INSERT INTO credit_grants(id,user_id,order_request_id,product_id,purchased_minutes,remaining_minutes,expires_at) VALUES ('g','u','o','p',200,1,'2099-01-01')");
  const hold = await reserveCreditMinutes(env, "u", 1);
  expect(hold).toBeTruthy();
  await releaseCreditReservation(env,hold!);
  expect((await getCreditSummary(env,"u")).availableMinutes).toBe(1);
  const again = await reserveCreditMinutes(env,"u",1);
  const job = (await consumeCreditReservation(env,again!,1))!.creditJobId;
  expect((await getCreditSummary(env,"u")).availableMinutes).toBe(0);
  expect(await canAccessCreditJob(env,"u",job)).toBe(true);
  expect(await canAccessCreditJob(env,"other",job)).toBe(false);
  expect(await claimCreditTranslation(env,"u",job)).toBe(true);
  expect(await claimCreditTranslation(env,"u",job)).toBe(false);
  db.exec("UPDATE credit_grants SET status='refunded'");
  expect(await canAccessCreditJob(env,"u",job)).toBe(false);
});
it("previews distinct items, rounds per item, and rolls UTC quotas into the next year", () => {
  const item = (id: string) => ({url: "https://tiktok.com/" + id, durationSec: 61});
  const plan = { pro: false, credits: 4, jobs: 1, seconds: 900, freeMax: 300, hardMax: 3600 };
  const first = estimate([item("1"), item("1?utm_source=x"), item("2")], plan);
  expect(first.rows.map(r => r.state)).toEqual(["free","duplicate","confirm_credits"]);
  expect(first.estimatedMinutes).toBe(2);
  const second = estimate([{ ...item("2"), saved: true }, {}, {url:item("3").url}, item("4")], plan);
  expect(second.overLimit).toBe(true);
  expect(second.rows.map(r => r.state)).toEqual(["reuse","invalid","duration_required","free"]);
  expect(estimate([item("1"),item("2")], { ...plan, pro:true, seconds:60 }).rows[0].state).toBe("monthly_minute_limit");
  expect(resetAt("month",new Date("2026-12-31T23:55:00Z"))).toBe("2027-01-01T00:00:00.000Z");
});
