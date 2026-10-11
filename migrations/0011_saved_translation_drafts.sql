-- User-requested bilingual drafts are private Library data, never auto-saved.
-- The parent transcript owns deletion; one independent draft per target language.
CREATE TABLE IF NOT EXISTS saved_translation_drafts (
  saved_transcript_id TEXT NOT NULL,
  target_language TEXT NOT NULL,
  segments_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (saved_transcript_id, target_language),
  FOREIGN KEY (saved_transcript_id) REFERENCES saved_transcripts(id) ON DELETE CASCADE
);
