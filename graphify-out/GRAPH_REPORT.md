# Graph Report - ResepKu  (2026-12-10)

## Corpus Check
- 109 files · ~51,856 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 1138 nodes · 3827 edges · 61 communities (44 shown, 17 thin omitted)
- Extraction: 85% EXTRACTED · 15% INFERRED · 0% AMBIGUOUS · INFERRED: 555 edges (avg confidence: 0.79)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5f370fae`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- integration_test.go
- api.ts
- time.Time
- memStore
- context.Context
- cn
- RecipeForm.tsx
- NewRouter
- Recipe
- Queries
- Coordinator
- Review
- Report
- postgres
- [id]/page.tsx
- rules
- frontend/package.json
- recipes/page.tsx
- devDependencies
- Resepku README
- profile/page.tsx
- compilerOptions
- components.json
- validation.ts
- go
- RecipeStep
- eslint.config.mjs
- RecipeIngredient
- 14 Cross-Concept Synchronizations (internal/syncs)
- Pepes Ayam Dish Photograph
- jobs
- postgres
- scripts
- Tumis Kangkung Dish Photograph
- frontend
- steps
- env
- with
- next
- tailwindcss
- e2e
- backend
- User Roles (visitor, member, admin)
- next.config.js
- postcss.config.mjs
- Monorepo Layout (/frontend, /backend, /docs)
- ResepKu Permanent Workspace Guardrails
- Phase 5: Unit, Integration & E2E Tests
- HTTP Security Headers & 1MB MaxBytesReader
- Resepku Status Handoff for Gemini
- Phase 7: Live Browser & Lighthouse Verification
- Pull Request Template
- github.com/resepku/backend
- Resepku Platform
- Service
- admin/page.tsx
- CountRecipesFilteredParams
- github.com/google/uuid.UUID
- package.json

## God Nodes (most connected - your core abstractions)
1. `memStore` - 57 edges
2. `cn()` - 54 edges
3. `Queries` - 50 edges
4. `Querier` - 47 edges
5. `NewRouter()` - 38 edges
6. `Coordinator` - 36 edges
7. `User` - 34 edges
8. `Server` - 30 edges
9. `writeError()` - 30 edges
10. `writeJSON()` - 29 edges

## Surprising Connections (you probably didn't know these)
- `Audit Completion Sprint (Part 1)` --conceptually_related_to--> `Audit Open Items (Coverage, Real Postgres, Mock Fallback, Vitest, CI Pinning)`  [INFERRED]
  docs/ai-log.md → frontend/RESEPKU-STATUS-FOR-GEMINI.md
- `Phase 2: HttpOnly Cookie Auth & Zod Validation` --implements--> `Constraints C3/C7: HttpOnly Cookie Authentication`  [INFERRED]
  docs/ai-log.md → .agent/rules/resepku-guardrails.md
- `Resepku README` --references--> `AI Use Report (Laporan Penggunaan AI)`  [EXTRACTED]
  README.md → docs/ai-use-report.md
- `Seed User Accounts (admin, member, visitor)` --conceptually_related_to--> `User Roles (visitor, member, admin)`  [INFERRED]
  README.md → docs/design-report.md
- `Phase 1: Monorepo Layout & Frontend Cleanup` --implements--> `Monorepo Layout (/frontend, /backend, /docs)`  [INFERRED]
  docs/ai-log.md → .agent/rules/resepku-guardrails.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **ResepKu Architectural & Security Guardrails (C2, B7, C3/C7, E2)** — agent_rules_resepku_guardrails_c2_concept_isolation, agent_rules_resepku_guardrails_b7_db_independence, agent_rules_resepku_guardrails_c2f_frontend_isolation, agent_rules_resepku_guardrails_c3_c7_httponly_auth, agent_rules_resepku_guardrails_e2_ai_activity_log [EXTRACTED 1.00]
- **ResepKu 6 Isolated Domain Concepts** — docs_design_report_concept_authentication, docs_design_report_concept_category_management, docs_design_report_concept_recipe_management, docs_design_report_concept_favoriting, docs_design_report_concept_review_management, docs_design_report_concept_moderation_management [EXTRACTED 1.00]

## Communities (61 total, 17 thin omitted)

### Community 0 - "integration_test.go"
Cohesion: 0.15
Nodes (14): categoryRequest, ctxKey, ingredientRequest, loginRequest, recipeRequest, registerRequest, reportRequest, resolveReportRequest (+6 more)

### Community 1 - "api.ts"
Cohesion: 0.09
Nodes (64): handleSaveCategory(), handleSubmit(), AuthContext, AuthContextValue, AuthProvider(), createCategory(), createRecipe(), createReport() (+56 more)

### Community 2 - "time.Time"
Cohesion: 0.09
Nodes (14): mockAuthStore, Store, newMockAuthStore(), CreateSessionParams, CreateUserParams, Favorite, GetSessionUserRow, ListUsersRow (+6 more)

### Community 3 - "memStore"
Cohesion: 0.18
Nodes (6): mockCategoryStore, Store, Category, CreateCategoryParams, UpdateCategoryParams, memStore

### Community 5 - "cn"
Cohesion: 0.14
Nodes (21): DEMO_ROLES, NAV_LINKS, Navbar(), DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioItem (+13 more)

### Community 6 - "RecipeForm.tsx"
Cohesion: 0.13
Nodes (20): LoginFormContent(), handleSubmit(), LoginPage(), NewRecipePage(), RegisterFormContent(), handleSubmit(), RegisterPage(), IngredientRow (+12 more)

### Community 7 - "NewRouter"
Cohesion: 0.18
Nodes (17): ipRateLimiter, PaginationMeta, Server, toRecipeInput(), clearSessionCookie(), maxBodyMiddleware(), newIPRateLimiter(), originCheckMiddleware() (+9 more)

### Community 8 - "Recipe"
Cohesion: 0.13
Nodes (6): newMockRecipeStore(), CreateRecipeParams, Recipe, SetRecipeVisibilityParams, UpdateRecipeParams, mockRecipeStore

### Community 9 - "Queries"
Cohesion: 0.10
Nodes (3): DBTX, Querier, Queries

### Community 10 - "Coordinator"
Cohesion: 0.05
Nodes (55): AuthResult, Role, Service, User, detUUID(), main(), main(), doReq() (+47 more)

### Community 11 - "Review"
Cohesion: 0.15
Nodes (5): CreateReviewParams, ListReviewsByRecipeParams, Review, SetReviewStatusParams, mockReviewStore

### Community 12 - "Report"
Cohesion: 0.15
Nodes (13): newMockModerationStore(), TestModerationService(), CreateReportParams, Report, UpdateReportStatusParams, Action, mockModerationStore, Report (+5 more)

### Community 13 - "postgres"
Cohesion: 0.06
Nodes (30): build, container_name, depends_on, environment, ports, context, postgres, APP_ENV (+22 more)

### Community 14 - "[id]/page.tsx"
Cohesion: 0.12
Nodes (26): load(), formatQty(), RecipeDetailPage(), handleDeleteRecipe(), handleDeleteReview(), handleOpenReport(), handleSubmitReport(), handleSubmitReview() (+18 more)

### Community 15 - "rules"
Cohesion: 0.08
Nodes (24): deny, files, deny, files, rules, deny, files, linters (+16 more)

### Community 16 - "frontend/package.json"
Cohesion: 0.08
Nodes (24): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, lucide-react@^0.475.0, next@15.5.29, @radix-ui/react-alert-dialog@^1.2.1, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-dropdown-menu@^2.2.1 (+16 more)

### Community 17 - "recipes/page.tsx"
Cohesion: 0.20
Nodes (15): CategoriesPage(), load(), HomePage(), load(), EditRecipePage(), RecipesExplorerContent(), RecipesPage(), TIME_FILTERS (+7 more)

### Community 18 - "devDependencies"
Cohesion: 0.12
Nodes (20): devDependencies, eslint@^9.27.0, eslint-config-next@15.5.29, @playwright/test@^1.50.0, postcss@^8.5.3, @types/node@^20.17.50, @types/react@^18.3.22, @types/react-dom@^18.3.7 (+12 more)

### Community 19 - "Resepku README"
Cohesion: 0.11
Nodes (15): Audit Completion Sprint (Part 1), Resepku AI Activity Log, Phase 2: HttpOnly Cookie Auth & Zod Validation, Phase 3: PostgreSQL Schema, sqlc & Seeder, Phase 4: Go Backend Architecture, Phase 6: CI/CD & Documentation, AI Use Report (Laporan Penggunaan AI), System Design Report (Laporan Desain Sistem) (+7 more)

### Community 20 - "profile/page.tsx"
Cohesion: 0.24
Nodes (12): ProfilePage(), handleDeleteRecipe(), handleRemoveFavorite(), AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter() (+4 more)

### Community 21 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 22 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 23 - "validation.ts"
Cohesion: 0.15
Nodes (16): zod@^3.24.4, CategoryForm, categorySchema, ingredientRowSchema, LoginForm, loginSchema, RecipeForm, recipeSchema (+8 more)

### Community 25 - "go"
Cohesion: 0.12
Nodes (15): go, emit_interface, emit_json_tags, out, overrides, package, sql_package, db_type (+7 more)

### Community 27 - "eslint.config.mjs"
Cohesion: 0.17
Nodes (8): compat, __dirname, eslintConfig, __filename, @eslint/eslintrc@^3.3.1, vitest@^3.1.3, @eslint/eslintrc, vitest

### Community 29 - "14 Cross-Concept Synchronizations (internal/syncs)"
Cohesion: 0.22
Nodes (8): Concept: Authentication (users, sessions), Concept: CategoryManagement (categories), Concept: Favoriting (favorites), Concept: ModerationManagement (reports), Concept: RecipeManagement (recipes, recipe_ingredients, recipe_steps), Concept: ReviewManagement (reviews), 14 Cross-Concept Synchronizations (internal/syncs), Full-Stack Architecture (Next.js 15, chi/v5, sqlc, pgx/v5, PostgreSQL 16)

### Community 30 - "Pepes Ayam Dish Photograph"
Cohesion: 0.22
Nodes (9): Woven Bamboo Serving Tray, Banana Leaf Wrapper and Liner, Spiced Chili and Turmeric Bumbu, Fresh Cucumber Slices, Pepes Ayam Dish Photograph, Indonesian Cuisine, Pepes Ayam (Spiced Chicken in Banana Leaf), Sambal Chili Condiment (+1 more)

### Community 31 - "jobs"
Cohesion: 0.25
Nodes (7): jobs, name, on, pull_request, push, branches, branches

### Community 32 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, env, image, options, ports, postgres

### Community 33 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 34 - "Tumis Kangkung Dish Photograph"
Cohesion: 0.38
Nodes (7): Tumis Kangkung Dish Photograph, Sliced Garlic, Sliced Red Chili Pepper, Cubed Tofu, Diced Tomato, Stir-Fried Water Spinach (Kangkung), White Oval Serving Plate

### Community 35 - "frontend"
Cohesion: 0.29
Nodes (7): defaults, run, defaults, name, runs-on, frontend, working-directory

### Community 36 - "steps"
Cohesion: 0.48
Nodes (7): steps, steps, steps, name, run, uses, working-directory

### Community 37 - "env"
Cohesion: 0.29
Nodes (7): DATABASE_URL, FRONTEND_ORIGIN, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_DISABLE_MOCK, PORT, TEST_DATABASE_URL, env

### Community 38 - "with"
Cohesion: 0.29
Nodes (7): with, cache, cache-dependency-path, go-version, node-version, version, working-directory

### Community 39 - "next"
Cohesion: 0.16
Nodes (13): next-themes@^0.4.6, ClientBody(), metadata, montserrat, RootLayout(), sourceSans, Footer(), Logo() (+5 more)

### Community 40 - "tailwindcss"
Cohesion: 0.40
Nodes (4): tailwindcss-animate@^1.0.7, tailwindcss@^3.4.17, tailwindcss, tailwindcss-animate

### Community 41 - "e2e"
Cohesion: 0.40
Nodes (5): name, needs, runs-on, services, e2e

### Community 42 - "backend"
Cohesion: 0.50
Nodes (4): name, runs-on, services, backend

### Community 43 - "User Roles (visitor, member, admin)"
Cohesion: 0.67
Nodes (3): User Roles (visitor, member, admin), Role-Based Permission Matrix, Seed User Accounts (admin, member, visitor)

### Community 57 - "Service"
Cohesion: 0.18
Nodes (5): IsFavoritedParams, RemoveFavoriteParams, errFavoriteStore, Service, Store

### Community 58 - "admin/page.tsx"
Cohesion: 0.19
Nodes (11): AdminPage(), handleChangeUserRole(), handleDeleteCategory(), handleDeleteRecipe(), handleResolveReport(), handleToggleUserBlocked(), TabsContent, TabsList (+3 more)

### Community 61 - "github.com/google/uuid.UUID"
Cohesion: 0.12
Nodes (3): GetRecipeRatingStatsRow, mockFavoriteStore, Store

### Community 62 - "package.json"
Cohesion: 0.38
Nodes (5): dependencies, @neon/config@^1.14.18, @neon/env@^2.1.21, @neon/config, @neon/env

## Knowledge Gaps
- **32 isolated node(s):** `github.com/resepku/backend`, `Phase 2: HttpOnly Cookie Auth & Zod Validation`, `Phase 3: PostgreSQL Schema, sqlc & Seeder`, `Phase 4: Go Backend Architecture`, `10 Frontend App Router Routes` (+27 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 251 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `userFromContext()` connect `NewRouter` to `integration_test.go`, `Coordinator`, `context.Context`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **What connects `github.com/resepku/backend`, `Phase 2: HttpOnly Cookie Auth & Zod Validation`, `Phase 3: PostgreSQL Schema, sqlc & Seeder` to the rest of the system?**
  _32 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `integration_test.go` be split into smaller, more focused modules?**
  _Cohesion score 0.1457319052255761 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `cn`, `RecipeForm.tsx`, `[id]/page.tsx`, `frontend/package.json`, `recipes/page.tsx`, `devDependencies`, `profile/page.tsx`, `admin/page.tsx`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Should `api.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08560140474100088 - nodes in this community are weakly interconnected._
- **Why does `react` connect `RecipeForm.tsx` to `api.ts`, `cn`, `next`, `[id]/page.tsx`, `frontend/package.json`, `recipes/page.tsx`, `devDependencies`, `profile/page.tsx`, `admin/page.tsx`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `time.Time` be split into smaller, more focused modules?**
  _Cohesion score 0.09438775510204081 - nodes in this community are weakly interconnected._