-- +goose Up
-- +goose StatementBegin

ALTER TABLE notifications
    DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE notifications
    ADD CONSTRAINT notifications_type_check
    CHECK (type IN ('recipe_pending', 'recipe_approved', 'recipe_rejected', 'review_reported', 'recipe_reported', 'recipe_reviewed'));

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

ALTER TABLE notifications
    DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE notifications
    ADD CONSTRAINT notifications_type_check
    CHECK (type IN ('recipe_pending', 'recipe_approved', 'recipe_rejected', 'review_reported', 'recipe_reported'));

-- +goose StatementEnd
