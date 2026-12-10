# Resepku — Resep Praktis & Hemat Anak Kos

Monorepo full-stack untuk platform resep masakan anak kos dalam Bahasa Indonesia yang bersih, cepat, dan bebas iklan.

## Struktur Monorepo

| Direktori | Deskripsi |
|---|---|
| `/frontend` | Aplikasi Next.js 15 (App Router, Tailwind CSS, shadcn/ui, Zod) |
| `/backend` | REST API Go (`chi/v5`, `pgx/v5`, `sqlc`, `goose`), 6 konsep terisolasi + `syncs` |
| `/docs` | Laporan desain, laporan teknis, OpenAPI spec, dan AI activity log |

## Peran Pengguna & Akun Seed

| Peran | Email | Kata Sandi | Hak Akses |
|---|---|---|---|
| `admin` | `admin@resepku.id` | `Password123!` | Moderasi laporan, kelola/hapus resep & ulasan, kelola kategori, kelola peran & blokir akun pengguna |
| `member` | `sari@resepku.id` | `Password123!` | Tulis/edit/hapus resep sendiri, favorit, ulasan, laporkan |
| `member` | `budi@resepku.id` | `Password123!` | Sama seperti member |
| `visitor` | *(tanpa login)* | — | Jelajah, cari, filter, skala porsi `1x/2x`, centang bahan/langkah |

## Cara Menjalankan Secara Lokal

### 1. Backend (`/backend`)
Salin `.env.example` menjadi `.env` dan isi `DATABASE_URL` PostgreSQL (lokal atau Neon/Supabase):
```powershell
cd backend
copy .env.example .env
goose -dir migrations postgres $env:DATABASE_URL up
go run ./cmd/seed
go run ./cmd/server
```
Server API berjalan di `http://localhost:8080` (`GET /healthz`).

### 2. Frontend (`/frontend`)
```powershell
cd frontend
copy .env.example .env.local
npm install
npm run dev
```
Aplikasi web berjalan di `http://localhost:3000`.

## Pengujian & Cakupan (Test Coverage)
- **Backend unit + HTTP integration tests:**
  ```powershell
  cd backend
  go test -coverpkg=./internal/concepts/...,./internal/syncs,./internal/api -coverprofile=coverage.out ./...
  ```
- **Frontend typecheck & lint:**
  ```powershell
  cd frontend
  npx tsc --noEmit
  npm run lint
  ```
- **Playwright E2E:** `cd frontend && npx playwright test`

## Dokumentasi Lengkap
- [Laporan Desain (`/docs/design-report.md`)](./docs/design-report.md)
- [Laporan Teknis (`/docs/technical-report.md`)](./docs/technical-report.md)
- [Spesifikasi OpenAPI (`/docs/openapi.yaml`)](./docs/openapi.yaml)
- [Log Aktivitas AI (`/docs/ai-log.md`)](./docs/ai-log.md)
- [Laporan Penggunaan AI (`/docs/ai-use-report.md`)](./docs/ai-use-report.md)
- [Catatan Mingguan (`/docs/weekly.md`)](./docs/weekly.md)
