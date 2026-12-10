-- +goose Up
-- +goose StatementBegin

-- Deduplicate any existing multiple reviews by the same user on the same recipe,
-- keeping the most recent review before enforcing UNIQUE (user_id, recipe_id).
DELETE FROM reviews a
USING reviews b
WHERE a.user_id = b.user_id
  AND a.recipe_id = b.recipe_id
  AND (a.created_at < b.created_at OR (a.created_at = b.created_at AND a.id < b.id));

ALTER TABLE reviews
    ADD CONSTRAINT uq_reviews_user_recipe UNIQUE (user_id, recipe_id);

-- Account moderation: allow admins to block/unblock user accounts.
ALTER TABLE users
    ADD COLUMN is_blocked BOOLEAN NOT NULL DEFAULT FALSE;

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
ALTER TABLE users
    DROP COLUMN IF EXISTS is_blocked;

ALTER TABLE reviews
    DROP CONSTRAINT IF EXISTS uq_reviews_user_recipe;
-- +goose StatementEnd
