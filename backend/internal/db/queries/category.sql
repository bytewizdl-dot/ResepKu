-- name: ListCategories :many
SELECT id, name, description
FROM categories
ORDER BY name ASC;

-- name: GetCategoryByID :one
SELECT id, name, description
FROM categories
WHERE id = $1
LIMIT 1;

-- name: GetCategoryByName :one
SELECT id, name, description
FROM categories
WHERE LOWER(name) = LOWER($1)
LIMIT 1;

-- name: CreateCategory :one
INSERT INTO categories (id, name, description)
VALUES ($1, $2, $3)
RETURNING id, name, description;

-- name: UpdateCategory :one
UPDATE categories
SET name = $2, description = $3
WHERE id = $1
RETURNING id, name, description;

-- name: DeleteCategory :exec
DELETE FROM categories
WHERE id = $1;
