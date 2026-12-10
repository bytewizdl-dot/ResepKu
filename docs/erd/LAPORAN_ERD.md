# Laporan Pembaruan ERD ResepKu (Berdasarkan Implementasi Database Terbaru)

Dokumen ini merangkum hasil analisis menyeluruh terhadap skema database PostgreSQL pada repositori **ResepKu** (`backend/migrations/001`–`004`, `backend/internal/db/models.go`, `backend/internal/db/queries/*.sql`, `backend/internal/concepts/*`, `backend/internal/syncs/syncs.go`, serta referensi alur pada `frontend/src/*`), beserta rincian perubahan dari ERD versi lama ke ERD versi terbaru.

File keluaran yang dihasilkan pada folder `docs/erd/`:
- `docs/erd/ERD_ResepKu.drawio` — Diagram utama yang dapat diedit di diagrams.net / Draw.io.
- `docs/erd/ERD_ResepKu.png` — Ekspor gambar resolusi tinggi (4500 × 2960 px, 300 DPI).
- `docs/erd/ERD_ResepKu.pdf` — Ekspor PDF landscape resolusi tinggi untuk dokumentasi dan pencetakan.
- `docs/erd/LAPORAN_ERD.md` — Laporan analisis dan validasi struktur database.

---

## 1. Daftar Seluruh Entitas (10 Tabel, 7 Konsep Terisolasi)

Sesuai aturan arsitektur `C2` (isolasi konsep) dan `B7` (tanpa SQL `FOREIGN KEY` lintas-konsep), database ResepKu terdiri dari **10 tabel fisik** yang dikelompokkan ke dalam **7 konsep**:

| No | Konsep | Nama Tabel | Deskripsi & Sumber Migrasi |
|---|---|---|---|
| 1 | `Authentication` | `users` | Data pengguna terdaftar beserta peran (`visitor`, `member`, `admin`) dan status blokir akun (`001`, `002`). |
| 2 | `Authentication` | `sessions` | Token sesi login `HttpOnly` cookie (`resepku_session`) beserta masa berlaku (`001`). |
| 3 | `CategoryManagement` | `categories` | Daftar kategori resep masakan anak kos (`001`). |
| 4 | `RecipeManagement` | `recipes` | Data utama resep beserta status moderasi/visibilitas dan catatan penolakan (`001`, `003`). |
| 5 | `RecipeManagement` | `recipe_ingredients` | Daftar bahan per resep (`qty`, `unit`, `name`, `sort_order`) (`001`). |
| 6 | `RecipeManagement` | `recipe_steps` | Urutan langkah memasak per resep (`step_number`, `instruction`) (`001`). |
| 7 | `Favoriting` | `favorites` | Tabel penghubung *Many-to-Many* resep favorit pengguna (`001`). |
| 8 | `ReviewManagement` | `reviews` | Ulasan & rating (`1..5`) per pasangan unik pengguna dan resep (`001`, `002`). |
| 9 | `ModerationManagement` | `reports` | Laporan konten bermasalah yang merujuk secara polimorfik ke `recipes` atau `reviews` (`001`). |
| 10 | `NotificationManagement` | `notifications` | Notifikasi untuk member dan admin terkait status verifikasi resep dan laporan masuk (`003`, `004`). |

> **Catatan Entitas Role:** Role `visitor`, `member`, dan `admin` direpresentasikan melalui kolom `users.role` (`CHECK (role IN ('visitor', 'member', 'admin'))`). `visitor` adalah pengunjung anonim yang tidak disimpan ke dalam tabel database terpisah maupun tabel sesi.

---

## 2. Daftar Primary Key (PK), Foreign Key (FK), dan Unique Key (UK)

| Tabel | Primary Key (PK) | Foreign Key (FK) Fisik SQL | Unique Key (UK) | Referensi Lintas-Konsep (Plain `UUID`, Non-FK SQL) |
|---|---|---|---|---|
| `users` | `id` (`UUID`) | — | `email` (`TEXT`) | — |
| `sessions` | `token` (`TEXT`) | `user_id` → `users(id)` `ON DELETE CASCADE` | — | — |
| `categories` | `id` (`UUID`) | — | `name` (`TEXT`) | — |
| `recipes` | `id` (`UUID`) | — | — | `author_id` → `users.id`, `category_id` → `categories.id` |
| `recipe_ingredients` | `id` (`UUID`) | `recipe_id` → `recipes(id)` `ON DELETE CASCADE` | — | — |
| `recipe_steps` | `id` (`UUID`) | `recipe_id` → `recipes(id)` `ON DELETE CASCADE` | — | — |
| `favorites` | Composite PK `(user_id, recipe_id)` | — | — | `user_id` → `users.id`, `recipe_id` → `recipes.id` |
| `reviews` | `id` (`UUID`) | — | Composite UK `uq_reviews_user_recipe (user_id, recipe_id)` | `recipe_id` → `recipes.id`, `user_id` → `users.id` |
| `reports` | `id` (`UUID`) | — | — | `reporter_id` → `users.id`, `target_id` → polimorfik (`recipes.id` / `reviews.id`) |
| `notifications` | `id` (`UUID`) | — | — | `user_id` → `users.id`, `recipe_id` (`NULL`) → `recipes.id` |

---

## 3. Penjelasan Relasi Antar Entitas

### A. Relasi dengan Physical SQL Foreign Key (Dalam Konsep yang Sama)
1. **`users` (1) ── (0..N) `sessions`** *(memiliki sesi)*
   - Didukung FK fisik `sessions.user_id REFERENCES users(id) ON DELETE CASCADE`. Satu pengguna bisa memiliki nol atau banyak sesi login aktif.
2. **`recipes` (1) ── (1..N) `recipe_ingredients`** *(memiliki bahan)*
   - Didukung FK fisik `recipe_ingredients.recipe_id REFERENCES recipes(id) ON DELETE CASCADE`. Secara logika bisnis (`recipe/service.go` & handler API), setiap resep wajib memiliki minimal 1 bahan.
3. **`recipes` (1) ── (1..N) `recipe_steps`** *(memiliki langkah)*
   - Didukung FK fisik `recipe_steps.recipe_id REFERENCES recipes(id) ON DELETE CASCADE`. Secara logika bisnis (`recipe/service.go` & handler API), setiap resep wajib memiliki minimal 1 langkah.

### B. Relasi Logis Lintas-Konsep (Plain `UUID`, Dikelola `internal/syncs`)
4. **`users` (1) -- (0..N) `recipes`** *(menulis resep)* via `recipes.author_id`.
5. **`categories` (1) -- (0..N) `recipes`** *(mengelompokkan)* via `recipes.category_id`.
6. **`users` (1) -- (0..N) `favorites`** *(menyimpan favorit)* & **`recipes` (1) -- (0..N) `favorites`** *(difavoritkan)*: membentuk relasi **M:N** antara `users` dan `recipes` dengan Composite PK `(user_id, recipe_id)`.
7. **`users` (1) -- (0..N) `reviews`** *(memberi ulasan)* & **`recipes` (1) -- (0..N) `reviews`** *(menerima ulasan)*: satu user hanya boleh memiliki maksimal satu ulasan per resep (`uq_reviews_user_recipe`, dengan perilaku *upsert* pada `CreateReview`).
8. **`users` (1) -- (0..N) `notifications`** *(menerima notifikasi)* via `notifications.user_id`.
9. **`recipes` (0..1) -- (0..N) `notifications`** *(dirujuk notifikasi)* via `notifications.recipe_id` yang bersifat nullable (`UUID NULL`).
10. **`users` (1) -- (0..N) `reports`** *(mengirim laporan)* via `reports.reporter_id`.

### C. Relasi Polimorfik (Tanpa SQL FK)
11. **`recipes` (0..1) ·· (0..N) `reports`** *(dilaporkan saat `target_type = 'recipe'`)* via `reports.target_id`.
12. **`reviews` (0..1) ·· (0..N) `reports`** *(dilaporkan saat `target_type = 'review'`)* via `reports.target_id`.

---

## 4. Perbedaan ERD Lama dengan ERD Baru

| Aspek | ERD Lama (Referensi Visual) | ERD Terbaru (Implementasi Aktual) |
|---|---|---|
| **Penamaan Tabel & Kolom** | Menggunakan istilah terjemahan (`USER`, `SESI_LOGIN`, `KATEGORI`, `RESEP`, `RESEP_BAHAN`, `LANGKAH_MEMASAK`, `ULASAN`, `FAVORIT`, `LAPORAN`, `id_user`, `nama_resep`, dll.). | Menggunakan nama tabel dan kolom persis sesuai SQL migration & model Go (`users`, `sessions`, `categories`, `recipes`, `recipe_ingredients`, `recipe_steps`, `reviews`, `favorites`, `reports`, `notifications`). |
| **Entitas Peran (`Visitor`, `Member`, `Admin`)** | Membuat 3 tabel fiktif terpisah (`PENGUNJUNG`, `ADMIN`, `MEMBER`) yang tidak ada di database. | Dihapus karena tidak ada di SQL migration; peran direpresentasikan oleh kolom `users.role` (`visitor`, `member`, `admin`), dan `visitor` adalah anonim tanpa sesi/tabel. |
| **Tabel Baru (`notifications`)** | Belum ada. | Ditambahkan lengkap sesuai `003` & `004` (`id`, `user_id`, `recipe_id`, `type`, `title`, `message`, `is_read`, `created_at`). |
| **Atribut Moderasi & Blokir Terbaru** | Tidak memiliki `users.is_blocked` maupun `recipes.moderation_note`. | Ditambahkan `users.is_blocked` (`BOOLEAN`, `002`) dan `recipes.moderation_note` (`TEXT`, `003`), serta status visibilitas terbaru (`pending`, `published`, `rejected`, `hidden`). |
| **Aturan Unik Ulasan** | Tidak menandai `UNIQUE (user_id, recipe_id)` pada `reviews`. | Ditandai sebagai Composite UK (`UK*` `uq_reviews_user_recipe`) sesuai migrasi `002` dan query *upsert* `ON CONFLICT`. |
| **Pembedaan FK vs Lintas-Konsep vs Polimorfik** | Semua garis digambar seragam tanpa membedakan FK fisik dan referensi lintas-konsep/polimorfik. | Dibedakan secara visual (garis solid = Physical SQL FK, garis putus-putus = Referensi Lintas-Konsep `B7`, garis titik-titik ungu = Polimorfik `target_id` + `target_type`). |
| **Tata Letak Visual** | Banyak garis relasi panjang saling bersilangan dari `PENGUNJUNG`, `ADMIN`, dan `MEMBER`. | Layout grid 3 lapis yang proporsional dengan **0 garis bersilangan**, label tidak bertabrakan, dan pengelompokan warna pastel per konsep. |

---

## 5. Fitur & Tabel Baru pada Program Terbaru

1. **Moderasi Publikasi Resep (`003_recipe_moderation_and_notifications.sql`)**:
   - `recipes.visibility_status` diperluas dari `('published', 'hidden')` menjadi `('pending', 'published', 'rejected', 'hidden')`.
   - `recipes.moderation_note` ditambahkan untuk menyimpan alasan penolakan dari Admin yang ditampilkan ke penulis resep.
2. **Pemblokiran Pengguna & Upsert Ulasan (`002_moderation_and_review_upsert.sql`)**:
   - `users.is_blocked` memungkinkan Admin memblokir/membuka blokir akun pengguna sekaligus mencabut sesi aktifnya.
   - `reviews` memiliki constraint `uq_reviews_user_recipe UNIQUE (user_id, recipe_id)` sehingga satu pengguna hanya menyimpan satu ulasan per resep (diperbarui otomatis jika mengulas ulang).
3. **Sistem Notifikasi Member & Admin (`003` & `004_admin_report_notifications.sql`)**:
   - Tabel `notifications` menyimpan notifikasi untuk Member (pengajuan pending, disetujui, ditolak) dan Admin (pengajuan resep baru, pengajuan ulang resep ditolak, laporan ulasan baru `review_reported`, dan laporan resep baru `recipe_reported`).

---

## 6. Rekomendasi Desain Terpisah (Tanpa Mengubah Kode)

1. **Sinkronisasi `docs/design-report.md`**: Bagian B3–B6 di `docs/design-report.md` masih mencantumkan 6 konsep dan 9 tabel (sebelum migrasi `002`–`004`). Disarankan untuk memperbarui bagian Mermaid ERD dan kamus data di dokumen tersebut agar selaras dengan `docs/erd/ERD_ResepKu.*`.
2. **Pembersihan Data Terkait saat `DeleteRecipe`**: Saat resep dihapus di `syncs.go`, aplikasi sudah membersihkan `favorites` dan `reviews`, namun belum membersihkan baris `notifications` atau `reports` yang merujuk `recipe_id` / `target_id` resep tersebut. Jika diinginkan di iterasi mendatang, dapat ditambahkan pembersihan atau penandaan status pada tabel terkait.
