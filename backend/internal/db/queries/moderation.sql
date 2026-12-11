-- name: CreateReport :one
INSERT INTO reports (id, reporter_id, target_id, target_type, reason, status)
VALUES ($1, $2, $3, $4, $5, 'pending')
RETURNING id, reporter_id, target_id, target_type, reason, status, created_at;

-- name: ListReports :many
SELECT id, reporter_id, target_id, target_type, reason, status, created_at
FROM reports
ORDER BY
    CASE WHEN status = 'pending' THEN 0 ELSE 1 END,
    created_at DESC;

-- name: GetReportByID :one
SELECT id, reporter_id, target_id, target_type, reason, status, created_at
FROM reports
WHERE id = $1
LIMIT 1;

-- name: UpdateReportStatus :one
UPDATE reports
SET status = $2
WHERE id = $1
RETURNING id, reporter_id, target_id, target_type, reason, status, created_at;

-- name: ResolvePendingReportsByTarget :exec
UPDATE reports
SET status = $3
WHERE target_type = $1
  AND target_id = $2
  AND status = 'pending';
