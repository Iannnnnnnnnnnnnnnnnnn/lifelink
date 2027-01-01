-- Run after initial schema setup. Safe to reapply to an existing PostgreSQL database.
BEGIN;
ALTER TABLE dating_records ADD COLUMN IF NOT EXISTS daily_post_id BIGINT;
ALTER TABLE dating_records ADD COLUMN IF NOT EXISTS calendar_event_id BIGINT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_dating_active_plan ON dating_records (relationship_id, calendar_event_id)
    WHERE status = 'ACTIVE' AND calendar_event_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_daily_space_time ON daily_posts (relationship_id, created_at DESC, id DESC)
    WHERE status = 'ACTIVE';
CREATE TABLE IF NOT EXISTS memory_build_status (
    user_id BIGINT NOT NULL, space_id BIGINT NOT NULL, completed_at TIMESTAMP NOT NULL,
    PRIMARY KEY (user_id, space_id)
);
-- Older installations may have the inbox table already.
CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY, receiver_user_id BIGINT NOT NULL, actor_user_id BIGINT,
    notification_type VARCHAR(80) NOT NULL, title TEXT NOT NULL, content TEXT,
    related_type VARCHAR(80), related_id BIGINT, relationship_id BIGINT,
    read_status VARCHAR(16) NOT NULL DEFAULT 'UNREAD', status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
    metadata JSONB, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, read_at TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_inbox_receiver_time ON notifications(receiver_user_id, created_at DESC, id DESC)
    WHERE status='ACTIVE';
COMMIT;
