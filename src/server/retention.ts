// Use the original scheduled time for retries. The index on updated_at
// bounds the scan, and a backlog never holds up an interactive request.
const BATCH_SIZE = 500;
const MAX_BATCHES = 8;

export async function pruneExpiredLimits(db: D1Database, scheduledTime: number) {
  const cutoff = Math.floor(scheduledTime / 1000) - 90 * 86400;
  if (!Number.isSafeInteger(cutoff) || cutoff <= 0) throw new Error("Invalid cleanup time");
  const statement = db.prepare(
    `DELETE FROM rate_limit WHERE rowid IN (
       SELECT rowid FROM rate_limit
       WHERE updated_at < datetime(?1, 'unixepoch')
       ORDER BY updated_at LIMIT ?2
     )`,
  ).bind(cutoff, BATCH_SIZE);
  let removed = 0;
  for (let batch = 0; batch < MAX_BATCHES; batch++) {
    const result = await statement.run();
    if (!result.success) throw new Error("Rate limit cleanup failed");
    removed += result.meta.changes;
    if (result.meta.changes < BATCH_SIZE) return removed;
  }
  console.warn("Rate limit cleanup reached its daily batch cap");
  return removed;
}
