-- name: ListReviewsByRecipe :many
SELECT id, recipe_id, user_id, rating, comment, status, created_at
FROM reviews
WHERE recipe_id = $1
  AND (sqlc.narg('include_hidden')::boolean IS TRUE OR status = 'visible')
ORDER BY created_at DESC;

-- name: GetReviewByID :one
SELECT id, recipe_id, user_id, rating, comment, status, created_at
FROM reviews
WHERE id = $1
LIMIT 1;

-- name: CreateReview :one
INSERT INTO reviews (id, recipe_id, user_id, rating, comment, status)
VALUES ($1, $2, $3, $4, $5, 'visible')
ON CONFLICT (user_id, recipe_id) DO UPDATE
SET rating = EXCLUDED.rating,
    comment = EXCLUDED.comment,
    status = 'visible',
    created_at = NOW()
RETURNING id, recipe_id, user_id, rating, comment, status, created_at;

-- name: DeleteReview :exec
DELETE FROM reviews
WHERE id = $1;

-- name: SetReviewStatus :one
UPDATE reviews
SET status = $2
WHERE id = $1
RETURNING id, recipe_id, user_id, rating, comment, status, created_at;

-- name: RemoveAllReviewsForRecipe :exec
DELETE FROM reviews
WHERE recipe_id = $1;

-- name: GetRecipeRatingStats :one
SELECT
    COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float8 AS avg_rating,
    COUNT(*)::int AS review_count
FROM reviews
WHERE recipe_id = $1
  AND status = 'visible';
