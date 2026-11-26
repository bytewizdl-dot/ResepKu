# Laporan Desain Sistem — Resepku

## Bagian A: Ringkasan Produk & Nilai Utama

Resepku adalah platform resep masakan anak kos berbahasa Indonesia yang dirancang dengan prinsip **langsung ke inti memasak**: tanpa iklan, tanpa popup, tanpa artikel pengantar panjang.

- **Target Pengguna:** Mahasiswa dan perantau kos dengan waktu terbatas (<= 15–30 menit), anggaran hemat, dan peralatan dapur minimalis (rice cooker, teflon, satu wajan).
- **Inspirasi Editorial:** Budget Bytes — latar putih bersih (`#FFFFFF`), teks hitam pekat (`#1B1B1B`), aksen kuning keemasan (`#FFC72C`), tipografi tegas (`Montserrat` 800/900 uppercase + `Source Sans 3`), dan tombol garis tegas `2px`.

---

## Bagian B: Arsitektur Konsep, Sinkronisasi & Desain Data (B2–B8)

### B2. Peran Pengguna (3 Peran)

| Peran | Deskripsi | Hak Akses Utama |
|---|---|---|
| `visitor` | Pengunjung anonim (tanpa sesi) | Jelajah beranda, cari & filter resep, lihat detail resep, skala porsi `1x/2x`, centang bahan & langkah |
| `member` | Pengguna terdaftar & masuk | Semua hak `visitor` + tulis/edit/hapus resep sendiri, simpan favorit, kirim ulasan & rating, laporkan konten |
| `admin` | Moderator & pengelola sistem | Semua hak `member` + moderasi laporan (`dismiss` / `hide`), CRUD kategori, ubah visibilitas resep, ubah peran pengguna |

### B3. Konsep Terisolasi (6 Konsep — `C2`)

1. **Authentication** (`users`, `sessions`) — Registrasi, login, logout, validasi token sesi `HttpOnly`, manajemen peran pengguna.
2. **CategoryManagement** (`categories`) — Daftar kategori dan CRUD kategori oleh admin.
3. **RecipeManagement** (`recipes`, `recipe_ingredients`, `recipe_steps`) — Pencarian berpaginasi, detail resep, buat/ubah/hapus resep, kontrol visibilitas (`published` / `hidden`).
4. **Favoriting** (`favorites`) — Daftar ID resep favorit per pengguna, toggle favorit, pembersihan favorit saat resep dihapus.
5. **ReviewManagement** (`reviews`) — Daftar ulasan per resep, tambah/hapus ulasan, hitung rata-rata rating, kontrol status ulasan (`visible` / `hidden`).
6. **ModerationManagement** (`reports`) — Kirim laporan (`recipe` / `review`), daftar laporan masuk, selesaikan laporan (`dismiss` / `resolved_hidden`).

### B4. Daftar Sinkronisasi (14 Syncs di `internal/syncs`)

1. `SearchRecipes`: Filter resep `published`, lalu perkaya dengan `author_name`, `category_name`, `avg_rating`, `review_count`.
2. `GetRecipeDetail`: Tolak akses `visitor` jika `visibility_status = hidden`; perkaya detail jika diizinkan.
3. `ListMyRecipes`: Wajib `member`/`admin`; ambil resep milik `user.ID` lalu perkaya.
4. `CreateRecipe`: Wajib `member`/`admin`; validasi `category_id` ada di `CategoryManagement`; buat resep `published`.
5. `UpdateRecipe`: Wajib `user.ID == author_id` atau `admin`; validasi `category_id`; perbarui resep, bahan, dan langkah.
6. `DeleteRecipe`: Wajib `user.ID == author_id` atau `admin`; hapus resep lalu bersihkan `Favorite.RemoveAllForRecipe` & `Review.RemoveAllForRecipe`.
7. `SetRecipeVisibility`: Wajib `admin`; ubah `visibility_status`.
8. `ListFavorites`: Wajib `member`/`admin`; ambil ID dari `Favoriting`, ambil detail resep `published`, perkaya.
9. `ToggleFavorite`: Wajib `member`/`admin`; pastikan resep ada & `published`; toggle di `Favoriting`.
10. `ListReviews`: Ambil ulasan `visible` lalu perkaya `user_name` dari `Authentication`.
11. `AddReview`: Wajib `member`/`admin`; pastikan resep ada & `published`; simpan ulasan `visible`.
12. `DeleteReview`: Wajib `user.ID == review.user_id` atau `admin`; hapus ulasan.
13. `SubmitReport`: Wajib `member`/`admin`; validasi target (`recipe` atau `review`) ada; buat laporan `pending`.
14. `ResolveReport`: Wajib `admin`; perbarui status laporan; jika `action = hide`, panggil `Recipe.SetVisibility(..., hidden)` atau `Review.SetReviewStatus(..., hidden)`.

### B5. Diagram Entitas-Relasi (Mermaid ERD — `B7` Tanpa FK Lintas-Konsep)

```mermaid
erDiagram
    USERS {
        uuid id PK
        text name
        text email UK
        text password_hash
        text role
        timestamptz created_at
    }
    SESSIONS {
        text token PK
        uuid user_id FK
        timestamptz expires_at
        timestamptz created_at
    }
    CATEGORIES {
        uuid id PK
        text name UK
        text description
    }
    RECIPES {
        uuid id PK
        uuid author_id "plain UUID (cross-concept)"
        uuid category_id "plain UUID (cross-concept)"
        text title
        text description
        int servings
        int cook_time_minutes
        text image_url
        text visibility_status
        timestamptz created_at
    }
    RECIPE_INGREDIENTS {
        uuid id PK
        uuid recipe_id FK
        double qty
        text unit
        text name
        int sort_order
    }
    RECIPE_STEPS {
        uuid id PK
        uuid recipe_id FK
        int step_number
        text instruction
    }
    FAVORITES {
        uuid user_id PK "plain UUID"
        uuid recipe_id PK "plain UUID"
        timestamptz created_at
    }
    REVIEWS {
        uuid id PK
        uuid recipe_id "plain UUID"
        uuid user_id "plain UUID"
        int rating
        text comment
        text status
        timestamptz created_at
    }
    REPORTS {
        uuid id PK
        uuid reporter_id "plain UUID"
        uuid target_id "plain UUID"
        text target_type
        text reason
        text status
        timestamptz created_at
    }

    USERS ||--o{ SESSIONS : "owns (same-concept FK)"
    RECIPES ||--o{ RECIPE_INGREDIENTS : "contains (same-concept FK)"
    RECIPES ||--o{ RECIPE_STEPS : "contains (same-concept FK)"
    USERS ..o{ RECIPES : "author_id (sync)"
    CATEGORIES ..o{ RECIPES : "category_id (sync)"
    USERS ..o{ FAVORITES : "user_id (sync)"
    RECIPES ..o{ FAVORITES : "recipe_id (sync)"
    RECIPES ..o{ REVIEWS : "recipe_id (sync)"
    USERS ..o{ REVIEWS : "user_id (sync)"
    USERS ..o{ REPORTS : "reporter_id (sync)"
```

### B6. Kamus Data Ringkas

- `users.role`: `'visitor' | 'member' | 'admin'`
- `recipes.visibility_status`: `'published' | 'hidden'`
- `reviews.status`: `'visible' | 'hidden'`
- `reports.target_type`: `'recipe' | 'review'`
- `reports.status`: `'pending' | 'resolved_hidden' | 'dismissed'`

### B7. Peta Situs & Alur Pengguna (10 Rute)

- `/` — Beranda (Hero pencarian, pil kategori, pita statistik, resep terbaru)
- `/recipes` — Jelajah & Pencarian (`?q=`, `?category=`, `?max_time=`, paginasi, state Loading/Empty/Error)
- `/recipes/[id]` — Detail Resep (Sticky *"Langsung ke Resep"*, skala `1x/2x`, tap-to-check bahan & langkah, Favorit, Laporkan, Ulasan)
- `/categories` — Daftar Kategori
- `/recipes/new` — Tulis Resep Baru (Member/Admin)
- `/recipes/[id]/edit` — Edit Resep (Author/Admin)
- `/profile` — Profil Saya (Tab *Resep Saya* & *Favorit Saya*)
- `/admin` — Panel Admin (Tab *Laporan Masuk*, *Kelola Kategori*, *Kelola Pengguna*)
- `/login` & `/register` — Autentikasi (`?redirect=`)

### B8. Wireframe Low-Fidelity (Anotasi)

- **Beranda (`/`):** `[Navbar Sticky]` -> `[Hero Kuning #FFC72C + Search Input]` -> `[Pil Kategori Horizontal]` -> `[Pita Statistik Abu-Abu]` -> `[Grid 3 Kolom Kartu Resep 4:3]` -> `[Footer Gelap #1B1B1B]`.
- **Detail Resep (`/recipes/[id]`):** `[Header Editorial + Meta + Tombol Favorit/Laporkan]` -> `[Foto 4:3]` -> `[Kartu Resep: Header Kuning + Pengali 1x/2x | Kolom Kiri Bahan Tap-to-Check | Kolom Kanan Langkah Tap-to-Check]` -> `[Form & Daftar Ulasan]` + `[Tombol Sticky Mobile "Langsung ke Resep"]`.
