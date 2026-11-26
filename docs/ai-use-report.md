# Laporan Penggunaan AI (AI Use Report) — Resepku

## 1. Alat AI yang Digunakan
- **Asisten Koding:** Antigravity IDE (Gemini & Claude Opus) untuk penulisan kode terstruktur, generasi query `sqlc`, unit test, dan dokumentasi.

## 2. Pembagian Kerja Manusia vs AI
- **Desain & Arsitektur (Manusia + AI):** Penentuan 6 konsep terisolasi (`C2`), batas tabel tanpa FK lintas-konsep (`B7`), autentikasi `HttpOnly` cookie (`C3`/`C7`), serta desain UI terinspirasi Budget Bytes dalam Bahasa Indonesia.
- **Implementasi & Pengujian:** AI membantu menulis boilerplate handler `chi/v5`, skema Zod, migrasi SQL `goose`, dan suite unit/integrasi test.
- **Verifikasi Manusia:** Seluruh output dikompilasi dan diuji menggunakan `npx tsc --noEmit`, `npm run lint`, `sqlc generate`, `go build ./...`, `go vet ./...`, dan `go test ./...`.

## 3. Mitigasi Risiko AI
- Semua dependensi dipin versi semver eksplisit di `package.json` dan `go.mod`.
- Isolasi konsep diverifikasi oleh aturan `depguard` di `backend/.golangci.yml`.
- Semua logika otorisasi (`401`/`403`) diuji secara eksplisit di `backend/internal/api/integration_test.go`.
