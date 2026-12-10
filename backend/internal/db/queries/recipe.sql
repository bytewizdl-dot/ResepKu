-- name: ListRecipesFiltered :many
SELECT id, author_id, category_id, title, description, servings, cook_time_minutes, image_url, visibility_status, moderation_note, created_at
FROM recipes
WHERE (sqlc.narg('include_hidden')::boolean IS TRUE OR visibility_status = 'published')
  AND (sqlc.narg('category_id')::uuid IS NULL OR category_id = sqlc.narg('category_id'))
  AND (sqlc.narg('max_time')::int IS NULL OR cook_time_minutes <= sqlc.narg('max_time'))
  AND (
    sqlc.narg('q')::text IS NULL
    OR sqlc.narg('q')::text = ''
    OR title ILIKE '%' || sqlc.narg('q') || '%'
    OR description ILIKE '%' || sqlc.narg('q') || '%'
    OR EXISTS (
      SELECT 1 FROM recipe_ingredients ri
      WHERE ri.recipe_id = recipes.id
        AND ri.name ILIKE '%' || sqlc.narg('q') || '%'
    )
  )
ORDER BY created_at DESC
LIMIT $1 OFFSET $2;

-- name: CountRecipesFiltered :one
SELECT COUNT(*)
FROM recipes
WHERE (sqlc.narg('include_hidden')::boolean IS TRUE OR visibility_status = 'published')
  AND (sqlc.narg('category_id')::uuid IS NULL OR category_id = sqlc.narg('category_id'))
  AND (sqlc.narg('max_time')::int IS NULL OR cook_time_minutes <= sqlc.narg('max_time'))
  AND (
    sqlc.narg('q')::text IS NULL
    OR sqlc.narg('q')::text = ''
    OR title ILIKE '%' || sqlc.narg('q') || '%'
    OR description ILIKE '%' || sqlc.narg('q') || '%'
    OR EXISTS (
      SELECT 1 FROM recipe_ingredients ri
      WHERE ri.recipe_id = recipes.id
        AND ri.name ILIKE '%' || sqlc.narg('q') || '%'
    )
  );

-- name: GetRecipeByID :one
SELECT id, author_id, category_id, title, description, servings, cook_time_minutes, image_url, visibility_status, moderation_note, created_at
FROM recipes
WHERE id = $1
LIMIT 1;

-- name: ListRecipesByAuthor :many
SELECT id, author_id, category_id, title, description, servings, cook_time_minutes, image_url, visibility_status, moderation_note, created_at
FROM recipes
WHERE author_id = $1
ORDER BY created_at DESC;

-- name: CreateRecipe :one
INSERT INTO recipes (id, author_id, category_id, title, description, servings, cook_time_minutes, image_url, visibility_status)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
RETURNING id, author_id, category_id, title, description, servings, cook_time_minutes, image_url, visibility_status, moderation_note, created_at;

-- name: UpdateRecipe :one
UPDATE recipes
SET category_id = $2,
    title = $3,
    description = $4,
    servings = $5,
    cook_time_minutes = $6,
    image_url = $7
WHERE id = $1
RETURNING id, author_id, category_id, title, description, servings, cook_time_minutes, image_url, visibility_status, moderation_note, created_at;

-- name: SetRecipeVisibility :one
UPDATE recipes
SET visibility_status = $2
WHERE id = $1
RETURNING id, author_id, category_id, title, description, servings, cook_time_minutes, image_url, visibility_status, moderation_note, created_at;

-- name: SetRecipeModeration :one
UPDATE recipes
SET visibility_status = $2,
    moderation_note = $3
WHERE id = $1
RETURNING id, author_id, category_id, title, description, servings, cook_time_minutes, image_url, visibility_status, moderation_note, created_at;

-- name: ListPendingRecipes :many
SELECT id, author_id, category_id, title, description, servings, cook_time_minutes, image_url, visibility_status, moderation_note, created_at
FROM recipes
WHERE visibility_status = 'pending'
ORDER BY created_at ASC;

-- name: DeleteRecipe :exec
DELETE FROM recipes
WHERE id = $1;

-- name: ListIngredientsByRecipe :many
SELECT id, recipe_id, qty, unit, name, sort_order
FROM recipe_ingredients
WHERE recipe_id = $1
ORDER BY sort_order ASC;

-- name: CreateIngredient :one
INSERT INTO recipe_ingredients (id, recipe_id, qty, unit, name, sort_order)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, recipe_id, qty, unit, name, sort_order;

-- name: DeleteIngredientsByRecipe :exec
DELETE FROM recipe_ingredients
WHERE recipe_id = $1;

-- name: ListStepsByRecipe :many
SELECT id, recipe_id, step_number, instruction
FROM recipe_steps
WHERE recipe_id = $1
ORDER BY step_number ASC;

-- name: CreateStep :one
INSERT INTO recipe_steps (id, recipe_id, step_number, instruction)
VALUES ($1, $2, $3, $4)
RETURNING id, recipe_id, step_number, instruction;

-- name: DeleteStepsByRecipe :exec
DELETE FROM recipe_steps
WHERE recipe_id = $1;
