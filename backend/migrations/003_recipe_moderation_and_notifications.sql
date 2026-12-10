-- +goose Up
-- +goose StatementBegin

ALTER TABLE recipes
    DROP CONSTRAINT IF EXISTS recipes_visibility_status_check;

ALTER TABLE recipes
    ADD CONSTRAINT recipes_visibility_status_check
    CHECK (visibility_status IN ('pending', 'published', 'rejected', 'hidden'));

ALTER TABLE recipes
    ADD COLUMN IF NOT EXISTS moderation_note TEXT NOT NULL DEFAULT '';

-- ============================================================================
-- Concept 7: NotificationManagement
-- Cross-concept IDs (user_id, recipe_id) are plain UUIDs (no SQL FK, B7).
-- ============================================================================
CREATE TABLE IF NOT EXISTS notifications (
    id         UUID PRIMARY KEY,
    user_id    UUID NOT NULL,
    recipe_id  UUID NULL,
    type       TEXT NOT NULL CHECK (type IN ('recipe_pending', 'recipe_approved', 'recipe_rejected')),
    title      TEXT NOT NULL,
    message    TEXT NOT NULL,
    is_read    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id_created ON notifications(user_id, created_at DESC);

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS notifications;
ALTER TABLE recipes DROP COLUMN IF EXISTS moderation_note;
ALTER TABLE recipes DROP CONSTRAINT IF EXISTS recipes_visibility_status_check;
ALTER TABLE recipes
    ADD CONSTRAINT recipes_visibility_status_check
    CHECK (visibility_status IN ('published', 'hidden'));
-- +goose StatementEnd
