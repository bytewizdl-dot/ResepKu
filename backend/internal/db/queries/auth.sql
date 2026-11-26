-- name: CreateUser :one
INSERT INTO users (id, name, email, password_hash, role)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, name, email, password_hash, role, created_at;

-- name: GetUserByEmail :one
SELECT id, name, email, password_hash, role, created_at
FROM users
WHERE LOWER(email) = LOWER($1)
LIMIT 1;

-- name: GetUserByID :one
SELECT id, name, email, password_hash, role, created_at
FROM users
WHERE id = $1
LIMIT 1;

-- name: ListUsers :many
SELECT id, name, email, role, created_at
FROM users
ORDER BY created_at ASC;

-- name: UpdateUserRole :one
UPDATE users
SET role = $2
WHERE id = $1
RETURNING id, name, email, role, created_at;

-- name: CreateSession :one
INSERT INTO sessions (token, user_id, expires_at)
VALUES ($1, $2, $3)
RETURNING token, user_id, expires_at, created_at;

-- name: GetSessionUser :one
SELECT u.id, u.name, u.email, u.role, s.expires_at
FROM sessions s
JOIN users u ON u.id = s.user_id
WHERE s.token = $1
  AND s.expires_at > NOW()
LIMIT 1;

-- name: DeleteSession :exec
DELETE FROM sessions
WHERE token = $1;
