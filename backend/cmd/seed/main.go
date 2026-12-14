package main

import (
	"context"
	"log"
	"os"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"

	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
	"github.com/resepku/backend/migrations"
)

func detUUID(key string) uuid.UUID {
	return uuid.NewSHA1(uuid.NameSpaceDNS, []byte("resepku:"+key))
}

func main() {
	shared.LoadEnvFile("../.env.local")
	shared.LoadEnvFile(".env.local")
	shared.LoadEnvFile(".env")
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL belum diset")
	}

	ctx := context.Background()
	poolCfg, err := pgxpool.ParseConfig(dbURL)
	if err != nil {
		log.Fatalf("gagal parse config database: %v", err)
	}
	poolCfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	pool, err := pgxpool.NewWithConfig(ctx, poolCfg)
	if err != nil {
		log.Fatalf("gagal koneksi database: %v", err)
	}
	defer pool.Close()

	if err := shared.EnsureSchema(ctx, pool, migrations.FS); err != nil {
		log.Fatalf("gagal migrasi skema database: %v", err)
	}

	q := db.New(pool)

	hashBytes, err := bcrypt.GenerateFromPassword([]byte("Password123!"), bcrypt.DefaultCost)
	if err != nil {
		log.Fatalf("gagal hash password: %v", err)
	}
	hash := string(hashBytes)

	// 1. Seed 3 Users
	users := []struct {
		id    uuid.UUID
		name  string
		email string
		role  string
	}{
		{detUUID("user:admin"), "Admin Resepku", "admin@resepku.id", "admin"},
		{detUUID("user:sari"), "Sari Rahma", "sari@resepku.id", "member"},
		{detUUID("user:budi"), "Budi Pratama", "budi@resepku.id", "member"},
	}

	for _, u := range users {
		_, err := q.GetUserByEmail(ctx, u.email)
		if err != nil {
			_, err = q.CreateUser(ctx, db.CreateUserParams{
				ID:           u.id,
				Name:         u.name,
				Email:        u.email,
				PasswordHash: hash,
				Role:         u.role,
			})
			if err != nil {
				log.Printf("skip/err user %s: %v", u.email, err)
			}
		}
	}

	// 2. Seed 5 Categories
	cats := []struct {
		id   uuid.UUID
		name string
		desc string
	}{
		{detUUID("cat:ayam"), "Ayam & Daging", "Olahan ayam dan daging praktis untuk anak kos."},
		{detUUID("cat:sayur"), "Sayuran & Tumis", "Tumisan sayur kilat 10-15 menit dengan bumbu iris."},
		{detUUID("cat:kos"), "Menu Anak Kos", "Menu hemat tanggal tua dengan alat seadanya."},
		{detUUID("cat:sarapan"), "Sarapan Cepat", "Menu pagi praktis sebelum berangkat kuliah atau kerja."},
		{detUUID("cat:minuman"), "Minuman & Dessert", "Camilan manis dan minuman segar teman begadang."},
	}

	for _, c := range cats {
		_, err := q.GetCategoryByID(ctx, c.id)
		if err != nil {
			_, err = q.CreateCategory(ctx, db.CreateCategoryParams{
				ID:          c.id,
				Name:        c.name,
				Description: c.desc,
			})
			if err != nil {
				log.Printf("skip/err category %s: %v", c.name, err)
			}
		}
	}

	// 3. Seed 8 Indonesian Recipes
	type ingSeed struct {
		qty  float64
		unit string
		name string
	}
	type recipeSeed struct {
		id          uuid.UUID
		authorID    uuid.UUID
		categoryID  uuid.UUID
		title       string
		desc        string
		servings    int32
		cookTime    int32
		imageURL    string
		ingredients []ingSeed
		steps       []string
	}

	sariID := detUUID("user:sari")
	budiID := detUUID("user:budi")

	recipes := []recipeSeed{
		{
			id:         detUUID("recipe:pepes-ayam"),
			authorID:   sariID,
			categoryID: detUUID("cat:ayam"),
			title:      "Pepes Ayam Kemangi",
			desc:       "Pepes ayam wangi kemangi tanpa kukusan besar—cukup taruh di sarangan rice cooker sambil menanak nasi!",
			servings:   2,
			cookTime:   35,
			imageURL:   "/images/pepes-ayam.jpg",
			ingredients: []ingSeed{
				{250, "gram", "dada atau paha ayam fillet, potong dadu"},
				{1, "ikat", "daun kemangi, ambil daunnya"},
				{4, "siung", "bawang merah, haluskan"},
				{2, "siung", "bawang putih, haluskan"},
				{1, "sdt", "kunyit bubuk"},
				{1, "batang", "serai, memarkan"},
			},
			steps: []string{
				"Aduk potongan ayam bersama bumbu halus, kunyit bubuk, garam, kaldu jamur, dan serai. Diamkan 10 menit.",
				"Tambahkan daun kemangi, lalu bungkus rapi menggunakan daun pisang atau aluminium foil.",
				"Kukus di atas sarangan rice cooker selama 25 menit hingga ayam matang empuk.",
				"Angkat dan sajikan hangat dengan nasi putih.",
			},
		},
		{
			id:         detUUID("recipe:tumis-kangkung"),
			authorID:   budiID,
			categoryID: detUUID("cat:sayur"),
			title:      "Tumis Kangkung Terasi",
			desc:       "Sayur andalan anak kos yang renyah, gurih, dan matang dalam 10 menit. Cukup satu wajan dan bumbu iris sederhana.",
			servings:   2,
			cookTime:   10,
			imageURL:   "/images/tumis-kangkung.jpg",
			ingredients: []ingSeed{
				{1, "ikat", "kangkung segar, siangi"},
				{3, "siung", "bawang merah, iris tipis"},
				{2, "siung", "bawang putih, cincang"},
				{3, "buah", "cabai rawit merah, iris serong"},
				{0.5, "sdt", "terasi bakar"},
				{1, "sdm", "saus tiram"},
			},
			steps: []string{
				"Cuci bersih kangkung dan tiriskan hingga kering.",
				"Tumis bawang merah, bawang putih, cabai rawit, dan terasi hingga harum.",
				"Besarkan api, masukkan kangkung, saus tiram, dan 50 ml air. Aduk cepat 2 menit.",
				"Koreksi rasa dan segera sajikan hangat.",
			},
		},
		{
			id:         detUUID("recipe:nasgor-kosan"),
			authorID:   budiID,
			categoryID: detUUID("cat:kos"),
			title:      "Nasi Goreng Telur Kosan",
			desc:       "Penyelamat nasi sisa semalam. Gurih kecap manis dan bawang putih geprek, siap dalam 12 menit tanpa ulekan.",
			servings:   1,
			cookTime:   12,
			imageURL:   "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=80",
			ingredients: []ingSeed{
				{1, "piring", "nasi putih dingin"},
				{2, "butir", "telur ayam"},
				{2, "siung", "bawang putih, geprek cincang"},
				{1.5, "sdm", "kecap manis"},
				{0.5, "sdt", "garam dan lada bubuk"},
			},
			steps: []string{
				"Buat orak-arik 1 butir telur lalu sisihkan ke pinggir wajan.",
				"Tumis bawang putih cincang hingga kecokelatan dan harum.",
				"Masukkan nasi putih, kecap manis, garam, dan lada. Aduk dengan api besar 3-4 menit.",
				"Sajikan dengan 1 telur ceplok di atasnya.",
			},
		},
		{
			id:         detUUID("recipe:tempe-orek"),
			authorID:   sariID,
			categoryID: detUUID("cat:kos"),
			title:      "Tempe Orek Manis Pedas Tahan 3 Hari",
			desc:       "Lauk hemat satu papan tempe yang bisa jadi stok makan 3 hari di kulkas kos. Manis gurihnya pas!",
			servings:   3,
			cookTime:   20,
			imageURL:   "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80",
			ingredients: []ingSeed{
				{1, "papan", "tempe, potong korek api"},
				{4, "siung", "bawang merah, iris"},
				{2, "siung", "bawang putih, iris"},
				{4, "buah", "cabai merah keriting, iris serong"},
				{3, "sdm", "kecap manis"},
			},
			steps: []string{
				"Goreng potongan tempe hingga setengah kering keemasan, tiriskan.",
				"Tumis bawang merah, bawang putih, dan cabai hingga harum.",
				"Tuang sedikit air dan kecap manis, masak hingga mengental.",
				"Masukkan tempe goreng, aduk rata hingga bumbu melapisi sempurna.",
			},
		},
		{
			id:         detUUID("recipe:mie-nyemek"),
			authorID:   budiID,
			categoryID: detUUID("cat:kos"),
			title:      "Mie Nyemek Kuah Susu & Telur",
			desc:       "Upgrade mie instan goreng jadi mie nyemek creamy pedas ala warmindo kekinian dalam 8 menit.",
			servings:   1,
			cookTime:   8,
			imageURL:   "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80",
			ingredients: []ingSeed{
				{1, "bungkus", "mie instan goreng"},
				{1, "butir", "telur ayam"},
				{100, "ml", "susu UHT full cream"},
				{100, "ml", "air"},
				{1, "lembar", "keju slice"},
			},
			steps: []string{
				"Didihkan air dan susu di panci kecil dengan api sedang-kecil.",
				"Masukkan mie, sawi hijau, cabai rawit, dan bumbu mie instan.",
				"Pecahkan telur saat mie setengah matang lalu aduk perlahan hingga kuah creamy.",
				"Tambahkan keju slice di atasnya, tutup 30 detik, lalu sajikan.",
			},
		},
		{
			id:         detUUID("recipe:sup-telur-tomat"),
			authorID:   sariID,
			categoryID: detUUID("cat:sayur"),
			title:      "Sup Telur Tomat 10 Menit",
			desc:       "Kuah asam-gurih menyegarkan dari tomat segar dan serabut telur. Cocok banget pas lagi flu atau hujan deras.",
			servings:   2,
			cookTime:   10,
			imageURL:   "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=900&q=80",
			ingredients: []ingSeed{
				{2, "buah", "tomat merah matang, potong dadu"},
				{2, "butir", "telur, kocok lepas"},
				{2, "siung", "bawang putih, memarkan"},
				{500, "ml", "air matang"},
			},
			steps: []string{
				"Tumis bawang putih dan potongan tomat hingga layu dan mengeluarkan sari.",
				"Tuang air, bumbui dengan garam, sedikit gula, dan lada hingga mendidih.",
				"Tuang kocokan telur perlahan sambil diaduk memutar membentuk serabut.",
				"Matikan api dan sajikan hangat.",
			},
		},
		{
			id:         detUUID("recipe:telur-dadar-padang"),
			authorID:   budiID,
			categoryID: detUUID("cat:sarapan"),
			title:      "Telur Dadar Padang Tebal Anti Kempes",
			desc:       "Rahasia telur dadar tebal ala rumah makan Padang dengan tambahan tepung beras dan daun bawang melimpah.",
			servings:   2,
			cookTime:   15,
			imageURL:   "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=80",
			ingredients: []ingSeed{
				{3, "butir", "telur ayam"},
				{2, "sdm", "tepung beras"},
				{2, "batang", "daun bawang, iris halus"},
				{2, "sdm", "cabai merah iris"},
			},
			steps: []string{
				"Larutkan tepung beras dengan 2 sdm air, kocok bersama telur dan semua bumbu.",
				"Panaskan minyak agak banyak di wajan kecil dengan api kecil.",
				"Tuang adonan, tutup wajan 4 menit hingga bawah kecokelatan.",
				"Balik perlahan dan masak 3 menit lagi hingga matang merata.",
			},
		},
		{
			id:         detUUID("recipe:roti-bakar-pisang"),
			authorID:   sariID,
			categoryID: detUUID("cat:minuman"),
			title:      "Roti Bakar Teflon Pisang Cokelat",
			desc:       "Sarapan manis atau camilan lembur tugas yang renyah di luar dan lumer di dalam, cukup pakai teflon.",
			servings:   1,
			cookTime:   7,
			imageURL:   "https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=900&q=80",
			ingredients: []ingSeed{
				{2, "lembar", "roti tawar"},
				{1, "buah", "pisang kepok atau cavendish, iris"},
				{2, "sdm", "meses cokelat"},
				{1, "sdm", "margarin"},
			},
			steps: []string{
				"Susun irisan pisang dan meses di antara dua lembar roti tawar.",
				"Oleskan margarin di sisi luar kedua permukaan roti.",
				"Panggang di teflon api kecil 2 menit per sisi hingga keemasan.",
			},
		},
	}

	for _, r := range recipes {
		if _, err := q.GetRecipeByID(ctx, r.id); err == nil {
			continue
		}
		img := pgtype.Text{Valid: false}
		if r.imageURL != "" {
			img = pgtype.Text{String: r.imageURL, Valid: true}
		}
		_, err := q.CreateRecipe(ctx, db.CreateRecipeParams{
			ID:               r.id,
			AuthorID:         r.authorID,
			CategoryID:       r.categoryID,
			Title:            r.title,
			Description:      r.desc,
			Servings:         r.servings,
			CookTimeMinutes:  r.cookTime,
			ImageUrl:         img,
			VisibilityStatus: "published",
		})
		if err != nil {
			log.Printf("err recipe %s: %v", r.title, err)
			continue
		}
		for idx, ing := range r.ingredients {
			_, _ = q.CreateIngredient(ctx, db.CreateIngredientParams{
				ID:        detUUID("ing:" + r.id.String() + ":" + string(rune('0'+idx))),
				RecipeID:  r.id,
				Qty:       ing.qty,
				Unit:      ing.unit,
				Name:      ing.name,
				SortOrder: int32(idx),
			})
		}
		for idx, st := range r.steps {
			_, _ = q.CreateStep(ctx, db.CreateStepParams{
				ID:          detUUID("step:" + r.id.String() + ":" + string(rune('0'+idx))),
				RecipeID:    r.id,
				StepNumber:  int32(idx + 1),
				Instruction: st,
			})
		}
	}

	// 4. Seed Reviews
	revID1 := detUUID("rev:pepes:sari")
	if _, err := q.GetReviewByID(ctx, revID1); err != nil {
		_, _ = q.CreateReview(ctx, db.CreateReviewParams{
			ID:       revID1,
			RecipeID: detUUID("recipe:pepes-ayam"),
			UserID:   budiID,
			Rating:   5,
			Comment:  "Praktis banget dimasak bareng nasi di rice cooker, hemat listrik kosan!",
		})
	}
	revID2 := detUUID("rev:kangkung:sari")
	if _, err := q.GetReviewByID(ctx, revID2); err != nil {
		_, _ = q.CreateReview(ctx, db.CreateReviewParams{
			ID:       revID2,
			RecipeID: detUUID("recipe:tumis-kangkung"),
			UserID:   sariID,
			Rating:   5,
			Comment:  "Beneran cuma 10 menit! Kangkungnya tetap hijau dan terasinya bikin nagih.",
		})
	}

	// 5. Seed Favorites
	_ = q.AddFavorite(ctx, db.AddFavoriteParams{
		UserID:   sariID,
		RecipeID: detUUID("recipe:tumis-kangkung"),
	})
	_ = q.AddFavorite(ctx, db.AddFavoriteParams{
		UserID:   budiID,
		RecipeID: detUUID("recipe:pepes-ayam"),
	})

	// 6. Seed 1 Pending Report
	repID := detUUID("rep:pending:1")
	if _, err := q.GetReportByID(ctx, repID); err != nil {
		_, _ = q.CreateReport(ctx, db.CreateReportParams{
			ID:         repID,
			ReporterID: sariID,
			TargetID:   detUUID("recipe:mie-nyemek"),
			TargetType: "recipe",
			Reason:     "Takaran susu 100 ml terasa terlalu banyak untuk 1 bungkus mie jika airnya juga 100 ml.",
		})
	}

	log.Println("Seeding Resepku selesai dengan sukses.")
}
