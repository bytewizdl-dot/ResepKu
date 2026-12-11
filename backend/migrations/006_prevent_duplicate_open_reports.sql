-- +goose Up
-- +goose StatementBegin
CREATE UNIQUE INDEX IF NOT EXISTS uq_reports_pending_user_target
    ON reports (reporter_id, target_type, target_id)
    WHERE status = 'pending';
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP INDEX IF EXISTS uq_reports_pending_user_target;
-- +goose StatementEnd
