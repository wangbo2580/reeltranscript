-- 0013_share_links · owner-controlled read-only sharing for Library items.
-- A share row hands out one unguessable token that serves a single saved
-- transcript read-only. It grants no edit rights and no access to any other
-- library data; deleting the row revokes the link immediately.

CREATE TABLE IF NOT EXISTS saved_transcript_shares (
  token               TEXT PRIMARY KEY,               -- 32 lowercase hex chars
  saved_transcript_id TEXT NOT NULL,
  owner_user_id       TEXT NOT NULL,                  -- redundant guard for owner-scoped deletes
  created_at          TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  FOREIGN KEY (saved_transcript_id) REFERENCES saved_transcripts(id) ON DELETE CASCADE
);

-- One active share per transcript; POST /api/library/[id]/share is idempotent.
CREATE UNIQUE INDEX IF NOT EXISTS idx_saved_transcript_shares_item
  ON saved_transcript_shares (saved_transcript_id);
