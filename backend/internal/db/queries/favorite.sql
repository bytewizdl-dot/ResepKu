-- name: ListFavoriteRecipeIDsByUser :many
SELECT recipe_id
FROM favorites
WHERE user_id = $1
ORDER BY created_at DESC;

-- name: ListFavoritesByUser :many
SELECT recipe_id, created_at
FROM favorites
WHERE user_id = $1
ORDER BY created_at DESC;

-- name: IsFavorited :one
SELECT EXISTS (
    SELECT 1 FROM favorites WHERE user_id = $1 AND recipe_id = $2
);

-- name: AddFavorite :exec
INSERT INTO favorites (user_id, recipe_id)
VALUES ($1, $2)
ON CONFLICT (user_id, recipe_id) DO NOTHING;

-- name: RemoveFavorite :exec
DELETE FROM favorites
WHERE user_id = $1 AND recipe_id = $2;

-- name: RemoveAllFavoritesForRecipe :exec
DELETE FROM favorites
WHERE recipe_id = $1;
