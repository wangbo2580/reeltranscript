-- ReelTranscript D1 schema · 0002_library
-- Source media is never stored. Transcript content is persisted only after an
-- authenticated user explicitly clicks "Save to Library".

CREATE TABLE IF NOT EXISTS saved_transcripts (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL,
  source_url      TEXT NOT NULL,
  platform        TEXT NOT NULL,
  title           TEXT,
  transcript      TEXT NOT NULL,
  language        TEXT,
  timestamps_json TEXT,
  analysis_json   TEXT,
  tags_json       TEXT,
  created_at      TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  updated_at      TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_saved_transcripts_user_created
  ON saved_transcripts (user_id, created_at DESC);
