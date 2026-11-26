-- +goose Up
-- +goose StatementBegin

-- ============================================================================
-- Concept 1: Authentication
-- ============================================================================
CREATE TABLE users (
    id            UUID PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('visitor', 'member', 'admin')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sessions (
    token      TEXT PRIMARY KEY,
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);

-- ============================================================================
-- Concept 2: CategoryManagement
-- ============================================================================
CREATE TABLE categories (
    id          UUID PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT ''
);

-- ============================================================================
-- Concept 3: RecipeManagement
-- Cross-concept IDs (author_id, category_id) are plain UUIDs (no SQL FK).
-- ============================================================================
CREATE TABLE recipes (
    id                UUID PRIMARY KEY,
    author_id         UUID NOT NULL,
    category_id       UUID NOT NULL,
    title             TEXT NOT NULL,
    description       TEXT NOT NULL,
    servings          INT NOT NULL CHECK (servings > 0),
    cook_time_minutes INT NOT NULL CHECK (cook_time_minutes > 0),
    image_url         TEXT NULL,
    visibility_status TEXT NOT NULL DEFAULT 'published' CHECK (visibility_status IN ('published', 'hidden')),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_recipes_author_id ON recipes(author_id);
CREATE INDEX idx_recipes_category_id ON recipes(category_id);
CREATE INDEX idx_recipes_visibility ON recipes(visibility_status);

CREATE TABLE recipe_ingredients (
    id         UUID PRIMARY KEY,
    recipe_id  UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    qty        DOUBLE PRECISION NOT NULL CHECK (qty > 0),
    unit       TEXT NOT NULL,
    name       TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_recipe_ingredients_recipe_id ON recipe_ingredients(recipe_id);

CREATE TABLE recipe_steps (
    id          UUID PRIMARY KEY,
    recipe_id   UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    step_number INT NOT NULL CHECK (step_number > 0),
    instruction TEXT NOT NULL
);

CREATE INDEX idx_recipe_steps_recipe_id ON recipe_steps(recipe_id);

-- ============================================================================
-- Concept 4: Favoriting
-- Cross-concept IDs (user_id, recipe_id) are plain UUIDs (no SQL FK).
-- ============================================================================
CREATE TABLE favorites (
    user_id    UUID NOT NULL,
    recipe_id  UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, recipe_id)
);

CREATE INDEX idx_favorites_recipe_id ON favorites(recipe_id);

-- ============================================================================
-- Concept 5: ReviewManagement
-- Cross-concept IDs (recipe_id, user_id) are plain UUIDs (no SQL FK).
-- ============================================================================
CREATE TABLE reviews (
    id         UUID PRIMARY KEY,
    recipe_id  UUID NOT NULL,
    user_id    UUID NOT NULL,
    rating     INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment    TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reviews_recipe_id ON reviews(recipe_id);
CREATE INDEX idx_reviews_user_id ON reviews(user_id);

-- ============================================================================
-- Concept 6: ModerationManagement
-- Cross-concept IDs (reporter_id, target_id) are plain UUIDs (no SQL FK).
-- ============================================================================
CREATE TABLE reports (
    id          UUID PRIMARY KEY,
    reporter_id UUID NOT NULL,
    target_id   UUID NOT NULL,
    target_type TEXT NOT NULL CHECK (target_type IN ('recipe', 'review')),
    reason      TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved_hidden', 'dismissed')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_target_id ON reports(target_id);

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS favorites;
DROP TABLE IF EXISTS recipe_steps;
DROP TABLE IF EXISTS recipe_ingredients;
DROP TABLE IF EXISTS recipes;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS users;
-- +goose StatementEnd
