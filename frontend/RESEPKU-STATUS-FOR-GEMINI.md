# Resepku: Status Handoff for Gemini

You wrote the 7-phase prompt that the agent has been executing. The project has moved from about 35-40% to about 80% since your earlier assessment. This file reports what exists now, checked against your phases, and what is still open.

**How this was checked:** a second reviewer read the code, config, and test structure of the new `ResepKu.zip`. Nothing was executed (no Go toolchain, no Postgres, no browser). Anything marked **Unverified** needs a real run before we trust it.

---

## Phase-by-phase status

| Phase | Status | Notes |
|---|---|---|
| 1. Monorepo and frontend cleanup | **Done** | `/frontend`, `/backend`, `/docs` all exist. `bun.lock`, `.same/`, `netlify.toml`, `react-grab`, `same-runtime`, and `allowedDevOrigins` are gone. `lint` is now `next lint`. |
| 2. HttpOnly cookie auth and Zod | **Done (mostly)** | `credentials: "include"` is used and the Bearer header and localStorage token are removed. `zod` is installed and `src/lib/validation.ts` exists. See "Open items" for the mock fallback. |
| 3. Schema, goose, sqlc, seeder | **Done** | 9 tables in `001_init.sql`, sqlc queries and generated code per concept, `cmd/seed`, `docker-compose.yml`, `Dockerfile`, and both `.env.example` files. |
| 4. Go backend architecture | **Done** | 6 isolated concept packages, `syncs` coordinator, thin handlers. 26 `/api/v1` routes plus `/healthz`, exactly as specified. `depguard` is configured. The session cookie is HttpOnly, SameSite=Lax, and Secure in production. bcrypt hashing and an IP rate limiter on `/reports` are in place. |
| 5. DB connection, tests, coverage | **Partial** | Tests exist, but coverage targets are **not met or not proven**. See below. |
| 6. CI/CD and docs | **Mostly done** | `ci.yml`, PR template, and all six docs files exist (`design-report`, `technical-report`, `openapi.yaml`, `ai-log`, `ai-use-report`, `weekly`). The CI has gaps, listed below. |
| 7. Live browser and Lighthouse | **Not done / Unverified** | No `docs/lighthouse/` folder, and no evidence of a live run against real Postgres. |

---

## What now exists (counts)

- **Endpoints:** 26 under `/api/v1` plus `/healthz`.
- **Tables:** 9, grouped by concept.
- **Concept unit tests (table-driven subtests):** auth 7, category 5, favorite 5, moderation 5, recipe 5, review 6, which is 33 in total (target was 30 or more).
- **API integration tests:** 9 subtests (target was 8 or more).
- **Playwright E2E:** 4 flows (public browse, lazy login with favorite and review, member create and edit, admin moderation).
- **CI jobs:** backend (golangci-lint, vet, race tests with coverage, govulncheck), frontend (lint, tsc, build), and E2E with a Postgres service.

---

## Open items

Ordered by priority.

1. **Coverage is unproven and the committed snapshot is low.** The committed `backend/coverage.out` works out to roughly **13%** statement coverage, against targets of 80% for concepts and syncs and 70% for the API. It may be stale, or taken from a run without a database. Rerun with a real `TEST_DATABASE_URL` and report the per-package numbers.
2. **Integration tests may not hit real Postgres.** `setupTestServer` in `internal/api/integration_test.go` only connects to Postgres when `TEST_DATABASE_URL` is set. Otherwise it quietly falls back to a mock. The brief requires integration tests against a real PostgreSQL instance. Make the test fail, or skip loudly, when the variable is missing.
3. **CI does not enforce the coverage thresholds.** The workflow prints `go tool cover -func` but never fails below 80% or 70%. Add a threshold check step.
4. **Mock fallback is still broad.** `api.ts` has 22 `withFallback(` calls. Phase 2 required the fallback only for network errors, 502, and 503, with real 400, 401, 403, and 404 errors shown in the UI and a 401 redirecting to `/login?redirect=<path>`. Verify that behavior, and disable the fallback in CI and production so it cannot hide real failures in E2E tests.
5. **No Vitest.** The course brief lists Vitest for frontend unit tests. Add a few tests, starting with the Zod schemas in `validation.ts`.
6. **Lighthouse and live verification (Phase 7) are missing.** Brief targets: Accessibility 90 or higher, Performance 80 or higher, on `/` and `/recipes`, with reports saved to `docs/lighthouse/`.
7. **CI uses unpinned tools.** `goose@latest`, `govulncheck@latest`, and golangci-lint `version: latest` can break the pipeline when a new release lands. Pin them.
8. **CSRF is not explicit.** Protection currently rests on SameSite=Lax plus CORS, with no Origin check. Either add one or document the reasoning in `technical-report.md` (C7 names CSRF).
9. **Repo hygiene.**
   - `backend/coverage`, `backend/coverage.out`, and `frontend/tsconfig.tsbuildinfo` are committed. Add them to `.gitignore`. Your Phase 1 asked for `tsbuildinfo` to be deleted.
   - There are two guardrails files in `.agent/rules/` (`guardrails.md` and `resepku-guardrails.md`). Keep one.

**Not checked (please verify):** `http.MaxBytesReader` (1 MB), security headers, the exact content of the 14 syncs against `syncs.go`, whether `openapi.yaml` matches the real routes, and whether the Mermaid ERD in `design-report.md` matches the migration.

---

## What I need from you next

1. A short, ordered fix list for open items 1-4 first, since they decide whether C8 is met.
2. The exact commands (PowerShell, Windows, no `-race` locally) to run the tests against a Neon or Supabase `DATABASE_URL` and print per-package coverage.
3. A pass/fail checklist for Phase 7 that the agent can follow without guessing.

Keep it concise.
