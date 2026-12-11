# Graph Report - ResepKu  (2026-12-11)

## Corpus Check
- 118 files · ~65,712 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .example 1, .drawio 1)

## Summary
- 1260 nodes · 4591 edges · 64 communities (44 shown, 20 thin omitted)
- Extraction: 84% EXTRACTED · 16% INFERRED · 0% AMBIGUOUS · INFERRED: 716 edges (avg confidence: 0.79)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c065db87`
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
- setupTestServer
- Review
- Report
- postgres
- RecipeDetailPage
- rules
- frontend/package.json
- recipes/page.tsx
- devDependencies
- Resepku README
- profile/page.tsx
- compilerOptions
- components.json
- index.ts
- User
- go
- RecipeStep
- eslint.config.mjs
- RecipeIngredient
- 14 Cross-Concept Synchronizations (internal/syncs)
- Pepes Ayam Dish Photograph
- Coordinator
- Store
- scripts
- Tumis Kangkung Dish Photograph
- Querier
- Laporan Pembaruan ERD ResepKu (Berdasarkan Implementasi Database Terbaru)
- Service
- Service
- next
- tailwindcss
- .Notify
- .SetUserBlocked
- User Roles (visitor, member, admin)
- next.config.js
- postcss.config.mjs
- Monorepo Layout (/frontend, /backend, /docs)
- ResepKu Permanent Workspace Guardrails
- Phase 5: Unit, Integration & E2E Tests
- HTTP Security Headers & 1MB MaxBytesReader
- Resepku Status Handoff for Gemini
- Phase 7: Live Browser & Lighthouse Verification
- .UpdateUserEmail
- github.com/resepku/backend
- Resepku Platform
- .RemoveFavorite
- admin/page.tsx
- Notification
- .UpdateUserRole
- github.com/google/uuid.UUID
- package.json
- Constraint C2: Concept Isolation

## God Nodes (most connected - your core abstractions)
1. `memStore` - 69 edges
2. `Queries` - 61 edges
3. `Querier` - 58 edges
4. `cn()` - 54 edges
5. `Coordinator` - 49 edges
6. `NewRouter()` - 46 edges
7. `User` - 44 edges
8. `writeError()` - 38 edges
9. `Server` - 38 edges
10. `writeJSON()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `0. OPERATING MODE & STRICT GUARDRAILS (READ FIRST)` --references--> `originCheckMiddleware()`  [INFERRED]
  agent_execution_runbook_security_domain_invariants.md → backend/internal/api/middleware.go
- `Task 2: Prevent Reporting, Reviewing, or Favoriting Non-Published Recipes` --references--> `Coordinator`  [INFERRED]
  agent_execution_runbook_security_domain_invariants.md → backend/internal/syncs/syncs.go
- `Task 4: Prevent Authors from Un-Hiding Moderator-Hidden Recipes` --references--> `Coordinator`  [INFERRED]
  agent_execution_runbook_security_domain_invariants.md → backend/internal/syncs/syncs.go
- `1. PRE-FLIGHT DISCOVERY (TOKEN-MINIMAL)` --references--> `Coordinator`  [INFERRED]
  agent_execution_runbook_security_domain_invariants.md → backend/internal/syncs/syncs.go
- `1. PRE-FLIGHT DISCOVERY (TOKEN-MINIMAL)` --references--> `Service`  [INFERRED]
  agent_execution_runbook_security_domain_invariants.md → backend/internal/concepts/moderation/service.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **ResepKu Architectural & Security Guardrails (C2, B7, C3/C7, E2)** — agent_rules_resepku_guardrails_c2_concept_isolation, agent_rules_resepku_guardrails_b7_db_independence, agent_rules_resepku_guardrails_c2f_frontend_isolation, agent_rules_resepku_guardrails_c3_c7_httponly_auth, agent_rules_resepku_guardrails_e2_ai_activity_log [EXTRACTED 1.00]
- **ResepKu 6 Isolated Domain Concepts** — docs_design_report_concept_authentication, docs_design_report_concept_category_management, docs_design_report_concept_recipe_management, docs_design_report_concept_favoriting, docs_design_report_concept_review_management, docs_design_report_concept_moderation_management [EXTRACTED 1.00]

## Communities (64 total, 20 thin omitted)

### Community 0 - "integration_test.go"
Cohesion: 0.14
Nodes (17): adminUpdateCredentialsRequest, categoryRequest, changeEmailRequest, changePasswordRequest, ctxKey, ingredientRequest, loginRequest, moderateRecipeRequest (+9 more)

### Community 1 - "api.ts"
Cohesion: 0.12
Nodes (52): handleDeleteRecipe(), handleSaveCategory(), handleDeleteRecipe(), handleDeleteRecipe(), handleSubmit(), AuthProvider(), adminUpdateUserCredentials(), ApiError (+44 more)

### Community 2 - "time.Time"
Cohesion: 0.11
Nodes (8): mockAuthStore, newMockAuthStore(), CreateSessionParams, CreateUserParams, Favorite, GetSessionUserRow, Session, User

### Community 3 - "memStore"
Cohesion: 0.15
Nodes (5): mockCategoryStore, Category, CreateCategoryParams, UpdateCategoryParams, memStore

### Community 4 - "context.Context"
Cohesion: 0.09
Nodes (4): AddFavoriteParams, IsFavoritedParams, UpdateUserPasswordParams, errFavoriteStore

### Community 5 - "cn"
Cohesion: 0.12
Nodes (25): DEMO_ROLES, NAV_LINKS, Navbar(), handleMarkAllRead(), handleNotificationClick(), DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem (+17 more)

### Community 6 - "RecipeForm.tsx"
Cohesion: 0.08
Nodes (37): LoginFormContent(), handleSubmit(), LoginPage(), handleChangeEmail(), handleChangePassword(), RegisterFormContent(), handleSubmit(), RegisterPage() (+29 more)

### Community 7 - "NewRouter"
Cohesion: 0.17
Nodes (18): ipRateLimiter, PaginationMeta, Server, toRecipeInput(), clearSessionCookie(), maxBodyMiddleware(), newIPRateLimiter(), originCheckMiddleware() (+10 more)

### Community 8 - "Recipe"
Cohesion: 0.10
Nodes (8): CountRecipesFilteredParams, CreateRecipeParams, ListRecipesFilteredParams, Recipe, SetRecipeModerationParams, SetRecipeVisibilityParams, UpdateRecipeParams, mockRecipeStore

### Community 9 - "Queries"
Cohesion: 0.21
Nodes (3): DBTX, ListUsersRow, Queries

### Community 10 - "setupTestServer"
Cohesion: 0.12
Nodes (30): detUUID(), main(), main(), doReq(), setupTestServer(), TestHTTPIntegration(), NewService(), TestAuthService() (+22 more)

### Community 11 - "Review"
Cohesion: 0.14
Nodes (6): CreateReviewParams, ListReviewsByRecipeParams, Review, SetReviewStatusParams, mockReviewStore, Store

### Community 12 - "Report"
Cohesion: 0.08
Nodes (26): 0. OPERATING MODE & STRICT GUARDRAILS (READ FIRST), 1. PRE-FLIGHT DISCOVERY (TOKEN-MINIMAL), 2. DETERMINISTIC EXECUTION TASKS, 3. VERIFICATION & COMPLETION PROTOCOL, AGENT EXECUTION RUNBOOK: RESEPKU DOMAIN & MODERATION INVARIANTS, Task 1: Block Self-Reporting on Recipes, Task 2: Prevent Reporting, Reviewing, or Favoriting Non-Published Recipes, Task 3: Prevent Duplicate Open Reports per User & Target (+18 more)

### Community 13 - "postgres"
Cohesion: 0.06
Nodes (30): build, container_name, depends_on, environment, ports, context, postgres, APP_ENV (+22 more)

### Community 14 - "RecipeDetailPage"
Cohesion: 0.15
Nodes (14): EditRecipePage(), load(), formatQty(), RecipeDetailPage(), handleDeleteReview(), handleOpenReport(), handleSubmitReport(), handleSubmitReview() (+6 more)

### Community 15 - "rules"
Cohesion: 0.07
Nodes (27): deny, files, deny, files, rules, deny, files, linters (+19 more)

### Community 16 - "frontend/package.json"
Cohesion: 0.08
Nodes (31): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, lucide-react@^0.475.0, next@15.5.29, next-themes@^0.4.6, @radix-ui/react-alert-dialog@^1.2.1, @radix-ui/react-dialog@^1.3.1 (+23 more)

### Community 17 - "recipes/page.tsx"
Cohesion: 0.13
Nodes (23): CategoriesPage(), load(), HomePage(), load(), RecipesExplorerContent(), RecipesPage(), TIME_FILTERS, RecipeCard() (+15 more)

### Community 18 - "devDependencies"
Cohesion: 0.10
Nodes (18): devDependencies, eslint@^9.27.0, eslint-config-next@15.5.29, @eslint/eslintrc@^3.3.1, @playwright/test@^1.50.0, postcss@^8.5.3, @types/node@^20.17.50, @types/react@^18.3.22 (+10 more)

### Community 19 - "Resepku README"
Cohesion: 0.13
Nodes (13): Audit Completion Sprint (Part 1), Resepku AI Activity Log, Phase 2: HttpOnly Cookie Auth & Zod Validation, Phase 3: PostgreSQL Schema, sqlc & Seeder, Phase 6: CI/CD & Documentation, AI Use Report (Laporan Penggunaan AI), System Design Report (Laporan Desain Sistem), 9-Table PostgreSQL Data Model (No Cross-Concept FKs) (+5 more)

### Community 20 - "profile/page.tsx"
Cohesion: 0.25
Nodes (13): ProfilePage(), handleRemoveFavorite(), AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader() (+5 more)

### Community 21 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 22 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 23 - "index.ts"
Cohesion: 0.08
Nodes (31): AdminEditCredentialsDialogProps, AuthContext, AuthContextValue, MOCK_CATEGORIES, MOCK_FAVORITE_IDS, MOCK_RECIPES, MOCK_REPORTS, MOCK_REVIEWS (+23 more)

### Community 24 - "User"
Cohesion: 0.19
Nodes (7): AuthResult, Role, Service, Store, User, generateToken(), requireAdmin()

### Community 25 - "go"
Cohesion: 0.12
Nodes (15): go, emit_interface, emit_json_tags, out, overrides, package, sql_package, db_type (+7 more)

### Community 27 - "eslint.config.mjs"
Cohesion: 0.18
Nodes (7): compat, __dirname, eslintConfig, __filename, vitest@^3.1.3, @eslint/eslintrc, vitest

### Community 29 - "14 Cross-Concept Synchronizations (internal/syncs)"
Cohesion: 0.22
Nodes (8): Concept: Authentication (users, sessions), Concept: CategoryManagement (categories), Concept: Favoriting (favorites), Concept: ModerationManagement (reports), Concept: RecipeManagement (recipes, recipe_ingredients, recipe_steps), Concept: ReviewManagement (reviews), 14 Cross-Concept Synchronizations (internal/syncs), Full-Stack Architecture (Next.js 15, chi/v5, sqlc, pgx/v5, PostgreSQL 16)

### Community 30 - "Pepes Ayam Dish Photograph"
Cohesion: 0.22
Nodes (9): Woven Bamboo Serving Tray, Banana Leaf Wrapper and Liner, Spiced Chili and Turmeric Bumbu, Fresh Cucumber Slices, Pepes Ayam Dish Photograph, Indonesian Cuisine, Pepes Ayam (Spiced Chicken in Banana Leaf), Sambal Chili Condiment (+1 more)

### Community 31 - "Coordinator"
Cohesion: 0.22
Nodes (4): requireMemberOrAdmin(), SearchQuery, Coordinator, EnrichedRecipe

### Community 32 - "Store"
Cohesion: 0.17
Nodes (14): newMockRecipeStore(), TestRecipeService(), validInput(), validateRecipeInput(), execGooseUp(), Ingredient, IngredientInput, Recipe (+6 more)

### Community 33 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 34 - "Tumis Kangkung Dish Photograph"
Cohesion: 0.38
Nodes (7): Tumis Kangkung Dish Photograph, Sliced Garlic, Sliced Red Chili Pepper, Cubed Tofu, Diced Tomato, Stir-Fried Water Spinach (Kangkung), White Oval Serving Plate

### Community 36 - "Laporan Pembaruan ERD ResepKu (Berdasarkan Implementasi Database Terbaru)"
Cohesion: 0.18
Nodes (10): 1. Daftar Seluruh Entitas (10 Tabel, 7 Konsep Terisolasi), 2. Daftar Primary Key (PK), Foreign Key (FK), dan Unique Key (UK), 3. Penjelasan Relasi Antar Entitas, 4. Perbedaan ERD Lama dengan ERD Baru, 5. Fitur & Tabel Baru pada Program Terbaru, 6. Rekomendasi Desain Terpisah (Tanpa Mengubah Kode), A. Relasi dengan Physical SQL Foreign Key (Dalam Konsep yang Sama), B. Relasi Logis Lintas-Konsep (Plain `UUID`, Dikelola `internal/syncs`) (+2 more)

### Community 37 - "Service"
Cohesion: 0.31
Nodes (5): RatingStats, Review, Service, Status, EnrichedReview

### Community 38 - "Service"
Cohesion: 0.33
Nodes (3): Category, Service, Store

### Community 39 - "next"
Cohesion: 0.19
Nodes (10): ClientBody(), metadata, montserrat, RootLayout(), sourceSans, Footer(), Logo(), LogoProps (+2 more)

### Community 40 - "tailwindcss"
Cohesion: 0.40
Nodes (4): tailwindcss-animate@^1.0.7, tailwindcss@^3.4.17, tailwindcss, tailwindcss-animate

### Community 41 - ".Notify"
Cohesion: 0.47
Nodes (4): toNotification(), Notification, Service, Type

### Community 43 - "User Roles (visitor, member, admin)"
Cohesion: 0.67
Nodes (3): User Roles (visitor, member, admin), Role-Based Permission Matrix, Seed User Accounts (admin, member, visitor)

### Community 58 - "admin/page.tsx"
Cohesion: 0.17
Nodes (22): ADMIN_TABS, AdminPage(), handleApproveRecipe(), handleChangeUserRole(), handleDeleteCategory(), handleRejectRecipe(), handleResolveReport(), handleToggleUserBlocked() (+14 more)

### Community 59 - "Notification"
Cohesion: 0.19
Nodes (5): CreateNotificationParams, MarkNotificationReadParams, Notification, mockNotificationStore, Store

### Community 61 - "github.com/google/uuid.UUID"
Cohesion: 0.07
Nodes (5): newMockFavoriteStore(), TestFavoriteService(), ListFavoritesByUserRow, Favorite, mockFavoriteStore

### Community 62 - "package.json"
Cohesion: 0.38
Nodes (5): dependencies, @neon/config@^1.14.18, @neon/env@^2.1.21, @neon/config, @neon/env

## Knowledge Gaps
- **31 isolated node(s):** `github.com/resepku/backend`, `Phase 2: HttpOnly Cookie Auth & Zod Validation`, `Phase 3: PostgreSQL Schema, sqlc & Seeder`, `Phase 4: Go Backend Architecture`, `10 Frontend App Router Routes` (+26 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 242 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `userFromContext()` connect `NewRouter` to `integration_test.go`, `User`, `context.Context`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **What connects `github.com/resepku/backend`, `Phase 2: HttpOnly Cookie Auth & Zod Validation`, `Phase 3: PostgreSQL Schema, sqlc & Seeder` to the rest of the system?**
  _31 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `integration_test.go` be split into smaller, more focused modules?**
  _Cohesion score 0.1430098904036354 - nodes in this community are weakly interconnected._
- **Why does `Coordinator` connect `Coordinator` to `integration_test.go`, `Store`, `Service`, `Service`, `NewRouter`, `.Notify`, `setupTestServer`, `Report`, `User`, `github.com/google/uuid.UUID`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `api.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1243885394828791 - nodes in this community are weakly interconnected._
- **Why does `react` connect `admin/page.tsx` to `cn`, `RecipeForm.tsx`, `next`, `RecipeDetailPage`, `frontend/package.json`, `recipes/page.tsx`, `profile/page.tsx`, `index.ts`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Should `time.Time` be split into smaller, more focused modules?**
  _Cohesion score 0.1126984126984127 - nodes in this community are weakly interconnected._