-- Agent 2: Recording & Uploads
-- Run with: node migrate_agent2_recording.js (if exists) or manual psql

ALTER TABLE orders ADD COLUMN IF NOT EXISTS video_s3_key VARCHAR(512);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS audio_s3_key VARCHAR(512);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS recording_status VARCHAR(50) DEFAULT 'not_started'; -- 'not_started', 'uploaded', 'processing', 'processed'
