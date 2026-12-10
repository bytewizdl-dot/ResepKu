-- name: CreateUser :one
INSERT INTO users (id, name, email, password_hash, role)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, name, email, password_hash, role, created_at, is_blocked;

-- name: GetUserByEmail :one
SELECT id, name, email, password_hash, role, created_at, is_blocked
FROM users
WHERE LOWER(email) = LOWER($1)
LIMIT 1;

-- name: GetUserByID :one
SELECT id, name, email, password_hash, role, created_at, is_blocked
FROM users
WHERE id = $1
LIMIT 1;

-- name: ListUsers :many
SELECT id, name, email, role, is_blocked, created_at
FROM users
ORDER BY created_at ASC;

-- name: UpdateUserRole :one
UPDATE users
SET role = $2
WHERE id = $1
RETURNING id, name, email, role, is_blocked, created_at;

-- name: SetUserBlocked :one
UPDATE users
SET is_blocked = $2
WHERE id = $1
RETURNING id, name, email, role, is_blocked, created_at;

-- name: UpdateUserEmail :one
UPDATE users
SET email = $2
WHERE id = $1
RETURNING id, name, email, role, is_blocked, created_at;

-- name: UpdateUserPassword :exec
UPDATE users
SET password_hash = $2
WHERE id = $1;

-- name: CreateSession :one
INSERT INTO sessions (token, user_id, expires_at)
VALUES ($1, $2, $3)
RETURNING token, user_id, expires_at, created_at;

-- name: GetSessionUser :one
SELECT u.id, u.name, u.email, u.role, u.is_blocked, s.expires_at
FROM sessions s
JOIN users u ON u.id = s.user_id
WHERE s.token = $1
  AND s.expires_at > NOW()
  AND u.is_blocked = FALSE
LIMIT 1;

-- name: DeleteSession :exec
DELETE FROM sessions
WHERE token = $1;

-- name: DeleteSessionsByUser :exec
DELETE FROM sessions
WHERE user_id = $1;
