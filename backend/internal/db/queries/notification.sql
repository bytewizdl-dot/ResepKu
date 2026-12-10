-- name: CreateNotification :one
INSERT INTO notifications (id, user_id, recipe_id, type, title, message)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, user_id, recipe_id, type, title, message, is_read, created_at;

-- name: ListNotificationsByUser :many
SELECT id, user_id, recipe_id, type, title, message, is_read, created_at
FROM notifications
WHERE user_id = $1
ORDER BY created_at DESC
LIMIT 50;

-- name: CountUnreadNotificationsByUser :one
SELECT COUNT(*)::BIGINT
FROM notifications
WHERE user_id = $1 AND is_read = FALSE;

-- name: MarkNotificationRead :one
UPDATE notifications
SET is_read = TRUE
WHERE id = $1 AND user_id = $2
RETURNING id, user_id, recipe_id, type, title, message, is_read, created_at;

-- name: MarkAllNotificationsRead :exec
UPDATE notifications
SET is_read = TRUE
WHERE user_id = $1 AND is_read = FALSE;
