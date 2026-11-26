# Laporan Teknis — Resepku

## 1. Diagram Arsitektur

```
[ Browser (Next.js 15 / React 18) ]
        |  fetch("/api/v1/...", { credentials: "include" })
        |  Cookie: resepku_session (HttpOnly, SameSite=Lax)
        v
[ Go HTTP Router (chi/v5) — internal/api ]
        |  Middleware: RequestID, RealIP, Recoverer, SecurityHeaders,
        |              MaxBytesReader(1MB), CORS (FRONTEND_ORIGIN),
        |              OriginCheck (CSRF), IP RateLimiter, SessionResolver
        v
[ Orchestration Layer — internal/syncs ]
        |  Cross-concept validation, ownership checks, enrichment, cascade cleanup
        +-------+--------+--------+---------+--------+------------+
        v       v        v        v         v        v            v
     [auth] [category] [recipe] [favorite] [review] [moderation]  (isolated concepts)
        |       |        |        |         |        |
        +-------+--------+--------+---------+--------+
                         |
                         v
              [ sqlc + pgx/v5 Pool ]
                         |
                         v
                 [ PostgreSQL 16 ]
```

## 2. Matriks Izin Akses (Permission Matrix)

| Aksi / Endpoint | `visitor` | `member` | `admin` |
|---|---|---|---|
| `GET /recipes`, `GET /recipes/{id}` (published), `GET /categories`, `GET /recipes/{id}/reviews` | ✅ | ✅ | ✅ |
| `POST /recipes`, `POST /favorites/{id}`, `POST /recipes/{id}/reviews`, `POST /reports` | ❌ (401) | ✅ | ✅ |
| `PUT /recipes/{id}`, `DELETE /recipes/{id}`, `DELETE /reviews/{id}` | ❌ (401) | ✅ (milik sendiri) / ❌ (403) | ✅ (semua) |
| `POST/PUT/DELETE /categories`, `GET/PATCH /admin/*`, `PATCH /recipes/{id}/visibility` | ❌ (401) | ❌ (403) | ✅ |

## 3. Panduan Gaya & Keamanan (`C2`, `B7`, `C3`, `C6`, `C7`)
- **Isolasi Konsep (`C2`):** Ditegakkan via `depguard` di `backend/.golangci.yml`.
- **Independensi Basis Data (`B7`):** Zero cross-concept SQL `FOREIGN KEY` di `backend/migrations/001_init.sql`.
- **Keamanan Autentikasi & CSRF (`C3`/`C7`):**
  - Token sesi acak 32-byte disimpan di `HttpOnly` cookie `resepku_session` (`SameSite=Lax`, `Path=/`, `Secure` di produksi); tidak pernah disimpan di `localStorage`.
  - Perlindungan CSRF ganda: atribut cookie `SameSite=Lax` dipadukan dengan middleware `originCheckMiddleware` untuk metode mutasi (`POST`, `PUT`, `PATCH`, `DELETE`) yang mengizinkan request tanpa header `Origin` (klien non-browser / `httptest`) dan menolak (`403 Forbidden`) jika `Origin` hadir namun tidak cocok dengan `FRONTEND_ORIGIN`.
- **Header Keamanan & Batas Payload:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, serta `http.MaxBytesReader` (1 MB) aktif di router Chi.
- **Validasi Ganda (`C6`):** Zod di frontend (`src/lib/validation.ts`) dan `go-playground/validator/v10` + domain checks di backend.

## 4. Ringkasan Pengujian & Cakupan
- **Backend:** 30+ table-driven unit test di 6 konsep, unit test layer orkestrasi di `internal/syncs/syncs_test.go`, serta 9 suite HTTP integration test terhadap PostgreSQL (`TEST_DATABASE_URL`) di `internal/api/integration_test.go`.
- **Frontend:** `vitest` (`src/lib/__tests__/validation.test.ts`), `npx tsc --noEmit`, `npm run lint`, dan 4 Playwright E2E specs (`frontend/e2e/resepku.spec.ts`).

## 5. Panduan Deployment
- **Containerized:** Jalankan `docker-compose up --build` untuk menyalakan `postgres:16-alpine` dan `backend` Go (`:8080`).
- **Cloud:** Deploy `/backend` (Docker) ke Render/Railway dengan `DATABASE_URL` Neon/Supabase & `APP_ENV=production`, dan `/frontend` ke Vercel dengan `NEXT_PUBLIC_API_URL` dan `NEXT_PUBLIC_DISABLE_MOCK=true`.
