# ResepKu — Permanent Workspace Guardrails

> These rules apply to every AI agent and contributor working on this monorepo.
> Rules are labelled with their constraint code (C2, B7, C3, C7, E2) for traceability.

---

## 1. Monorepo Layout

The repo root **must** contain exactly three top-level source directories:

| Directory   | Purpose                                      |
|-------------|----------------------------------------------|
| `/frontend` | Next.js presentation layer                   |
| `/backend`  | Go API server, concepts, syncs, migrations   |
| `/docs`     | Architecture decisions, AI log, runbooks     |

Do **not** create additional top-level source directories (e.g. `/shared`, `/lib`, `/infra` at root level).

---

## 2. Concept Isolation — C2

Packages inside `backend/internal/concepts/*` are **strictly isolated**:

- A concept package **MUST NEVER** import another concept package.
- A concept package **MUST NEVER** import `internal/syncs`.
- A concept package **MUST NEVER** import `internal/api`.
- Cross-concept orchestration lives **exclusively** in `internal/syncs`.
- Shared primitives (types, errors, utils) go in `internal/shared` or `internal/pkg` — never in a concept.

**Violation example (forbidden):**
```go
// backend/internal/concepts/recipes/service.go
import "resepku/internal/concepts/users" // ❌ NEVER
import "resepku/internal/syncs"          // ❌ NEVER
```

---

## 3. Database Independence — B7

SQL `FOREIGN KEY` constraints are **only** permitted between tables that belong to the **same concept**.

| Scenario                              | Constraint allowed? |
|---------------------------------------|---------------------|
| `recipes.ingredients` → `recipes.id` | ✅ Yes (same concept) |
| `favorites.recipe_id` → `recipes.id` | ❌ No (cross-concept) |
| `recipes.author_id` → `users.id`     | ❌ No (cross-concept) |

Cross-concept IDs **must** be plain `UUID` columns with no `REFERENCES` clause:

```sql
-- ✅ Correct
author_id UUID NOT NULL,          -- plain UUID, no FK

-- ❌ Forbidden
author_id UUID REFERENCES users(id)
```

Referential integrity across concepts is enforced at the application layer inside `internal/syncs`.

---

## 4. Frontend Isolation — C2 (Frontend)

`/frontend` is **presentation-only**:

- **No** Next.js API routes (`/app/api/**` or `/pages/api/**`).
- **No** Next.js Server Actions that call the database directly.
- **No** database clients, ORMs, or Prisma inside `/frontend`.
- All data fetching calls the backend via `/api/v1` with `credentials: "include"`.

```ts
// ✅ Correct
const res = await fetch("/api/v1/recipes", { credentials: "include" });

// ❌ Forbidden — direct DB or server action with DB access
import { db } from "@/lib/db";
```

---

## 5. Authentication — C3 / C7

- Session token is stored in an **`HttpOnly` cookie** named `resepku_session`.
- Cookie attributes: `SameSite=Lax`, `Secure` (in production), `Path=/`.
- **Never** store session tokens in `localStorage`, `sessionStorage`, or non-HttpOnly cookies.
- **Never** use `Authorization: Bearer <token>` headers for browser-originated requests.

```go
// ✅ Correct cookie setup (Go)
http.SetCookie(w, &http.Cookie{
    Name:     "resepku_session",
    Value:    token,
    HttpOnly: true,
    SameSite: http.SameSiteLaxMode,
    Path:     "/",
    Secure:   isProd,
})
```

---

## 6. AI Activity Log — E2

After every **major phase** of AI-assisted work (new feature, refactor, schema change, significant bug fix), append a row to `/docs/ai-log.md`:

```markdown
| 2026-11-26 | Phase name / description | Key decisions made | Author/Agent |
```

The log file must exist at `/docs/ai-log.md` with a header row:

```markdown
| Date | Phase | Key Decisions | Agent |
|------|-------|---------------|-------|
```

Failing to log is treated as an incomplete task.

---

## Summary Cheatsheet

| Code | Rule |
|------|------|
| C2   | Concepts never import each other, syncs, or api |
| B7   | No cross-concept SQL FOREIGN KEY constraints |
| C2-F | Frontend is presentation-only; no API routes or DB |
| C3   | HttpOnly `resepku_session` cookie only |
| C7   | No localStorage tokens |
| E2   | Append to `/docs/ai-log.md` after every major phase |
