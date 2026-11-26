# Catatan Mingguan Pengembangan (Weekly Log) — Resepku

## Minggu 1–2: Perancangan & Fondasi Frontend
- Menetapkan konsep desain editorial ala Budget Bytes dalam Bahasa Indonesia tanpa iklan atau popup.
- Membangun 10 rute Next.js App Router (`/`, `/recipes`, `/recipes/[id]`, `/categories`, `/recipes/new`, `/recipes/[id]/edit`, `/profile`, `/admin`, `/login`, `/register`).

## Minggu 3: Pembersihan Monorepo, Keamanan Auth & Validasi
- Membersihkan sisa file konfigurasi lama dan menyelaraskan struktur `/frontend`, `/backend`, `/docs`.
- Mengganti autentikasi ke `HttpOnly` cookie (`resepku_session`) dengan `credentials: "include"`.
- Menambahkan validasi form berbasis Zod (`src/lib/validation.ts`).

## Minggu 4: Backend Go, Skema PostgreSQL, Pengujian & CI/CD
- Merancang skema 9 tabel PostgreSQL (`001_init.sql`) dengan isolasi antar-konsep (`B7`) dan menghasilkan kode query via `sqlc`.
- Mengimplementasikan 6 konsep terisolasi, layer orkestrasi `syncs`, serta 26 endpoint REST di `chi/v5`.
- Menulis 30+ unit test konsep, 9 suite HTTP integration test, 4 skenario Playwright E2E, pipeline GitHub Actions CI, dan dokumentasi lengkap di `/docs`.
