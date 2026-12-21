import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { pruneExpiredLimits } from "../src/server/retention";

const clock = Date.parse("2026-12-21T19:43:00Z");

function fixture() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync("migrations/0001_init.sql", "utf8"));
  const db = {
    prepare(query: string) {
      const stmt = sql.prepare(query);
      return {
        bind(...params: number[]) {
          return { run: async () => ({ success: true, meta: stmt.run(...params) }) };
        },
      };
    },
  } as unknown as D1Database;
  return { sql, db };
}

test("only limits strictly older than 90 days expire, even on replay", async () => {
  const { sql, db } = fixture();
  try {
    sql.exec(`
      INSERT INTO rate_limit VALUES
        ('one', 'day', 3, '2026-09-22 19:42:59'),
        ('one', 'hour', 1, '2026-09-22 19:43:00'),
        ('two', 'upload', 2, '2026-09-22 19:43:01');
      INSERT INTO user_usage VALUES ('example', '2026-01', 27);
    `);
    assert.equal(await pruneExpiredLimits(db, clock), 1);
    assert.equal(await pruneExpiredLimits(db, clock), 0);
    assert.deepEqual(sql.prepare("SELECT window_key FROM rate_limit ORDER BY window_key").all()
      .map(row => row.window_key), ["hour", "upload"]);
    assert.equal(sql.prepare("SELECT count FROM user_usage").get()?.count, 27);
    await assert.rejects(pruneExpiredLimits(db, NaN), /Invalid cleanup time/);
  } finally {
    sql.close();
  }
});

test("a cleanup bounds each run and drains a backlog over multiple runs", async () => {
  const { sql, db } = fixture();
  try {
    sql.exec(`WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<4011)
      INSERT INTO rate_limit SELECT x,'day',3,'2026-01-01 00:00:00' FROM n`);
    assert.equal(await pruneExpiredLimits(db, clock), 4000);
    assert.equal(await pruneExpiredLimits(db, clock + 86400000), 11);
  } finally {
    sql.close();
  }
});
