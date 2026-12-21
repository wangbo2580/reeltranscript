-- No content, signed URLs or raw IPs in the operation journal.
CREATE TABLE transcription_receipts (
  receipt TEXT PRIMARY KEY,
  state TEXT NOT NULL CHECK(state IN ('processing','completed','failed')),
  credit_job_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX transcription_receipts_age ON transcription_receipts(created_at);
ALTER TABLE saved_transcripts ADD COLUMN credit_job_id TEXT;
ALTER TABLE saved_transcripts ADD COLUMN original_transcript TEXT;
ALTER TABLE saved_transcripts ADD COLUMN original_timestamps_json TEXT;
