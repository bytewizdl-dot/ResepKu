import type { Category, Recipe, Report, Review, User } from "@/types";

export const MOCK_USERS: User[] = [
    {
        id: "user-member-1",
        name: "Raka Pratama",
        email: "raka@anak-kos.id",
        role: "member",
    },
    {
        id: "user-member-2",
        name: "Siti Rahma",
        email: "siti@anak-kos.id",
        role: "member",
    },
    {
        id: "user-admin-1",
        name: "Admin Resepku",
        email: "admin@resepku.id",
        role: "admin",
    },
];

export const MOCK_CATEGORIES: Category[] = [
    {
        id: "cat-tumisan",
        name: "Tumisan 15 Menit",
        description: "Masakan wajan cepat dengan bumbu dapur minimalis.",
    },
    {
        id: "cat-rice-cooker",
        name: "Menu Rice Cooker",
        description: "Masak nasi sekaligus lauk cuma pakai satu rice cooker kos.",
    },
    {
        id: "cat-telur-tempe",
        name: "Telur & Tempe",
        description: "Protein murah meriah andalan tanggal tua.",
    },
    {
        id: "cat-mie-nasi",
        name: "Mie & Nasi",
        description: "Kreasi mie instan dan nasi goreng naik kelas.",
    },
    {
        id: "cat-kuah-hangat",
        name: "Kuah Hangat",
        description: "Sup dan hidangan berkuah segar saat hujan atau kurang sehat.",
    },
    {
        id: "cat-sarapan",
        name: "Sarapan & Camilan",
        description: "Menu pagi praktis sebelum kelas jam 7 atau teman begadang.",
    },
];

export const MOCK_RECIPES: Recipe[] = [
    {
        id: "resep-tumis-kangkung-terasi",
        author_id: "user-member-1",
        author_name: "Raka Pratama",
        category_id: "cat-tumisan",
        category_name: "Tumisan 15 Menit",
        title: "Tumis Kangkung Terasi Kilat",
        description:
            "Sayur andalan anak kos yang renyah, gurih, dan matang dalam 10 menit. Cukup satu wajan dan bumbu iris sederhana.",
        servings: 2,
        cook_time_minutes: 10,
        image_url: "/images/tumis-kangkung.jpg",
        visibility_status: "published",
        created_at: "2026-11-20T08:00:00Z",
        avg_rating: 4.8,
        review_count: 2,
        ingredients: [
            { id: "ing-1", qty: 1, unit: "ikat", name: "kangkung segar, siangi" },
            { id: "ing-2", qty: 3, unit: "siung", name: "bawang merah, iris tipis" },
            { id: "ing-3", qty: 2, unit: "siung", name: "bawang putih, cincang" },
            { id: "ing-4", qty: 3, unit: "buah", name: "cabai rawit merah, iris serong" },
            { id: "ing-5", qty: 0.5, unit: "sdt", name: "terasi bakar" },
            { id: "ing-6", qty: 1, unit: "sdm", name: "saus tiram" },
            { id: "ing-7", qty: 50, unit: "ml", name: "air matang" },
            { id: "ing-8", qty: 2, unit: "sdm", name: "minyak goreng" },
        ],
        steps: [
            {
                id: "step-1",
                step_number: 1,
                instruction:
                    "Cuci bersih kangkung yang sudah dipetik, lalu tiriskan agar airnya tidak membuat minyak meletup.",
            },
            {
                id: "step-2",
                step_number: 2,
                instruction:
                    "Panaskan minyak dengan api sedang. Tumis bawang merah, bawang putih, cabai rawit, dan terasi hingga harum.",
            },
            {
                id: "step-3",
                step_number: 3,
                instruction:
                    "Besarkan api, masukkan kangkung, saus tiram, dan air. Aduk cepat selama 2 menit sampai kangkung layu tapi tetap hijau renyah.",
            },
            {
                id: "step-4",
                step_number: 4,
                instruction: "Koreksi rasa dan segera angkat. Sajikan hangat dengan nasi putih.",
            },
        ],
    },
    {
        id: "resep-pepes-ayam-kemangi",
        author_id: "user-member-2",
        author_name: "Siti Rahma",
        category_id: "cat-rice-cooker",
        category_name: "Menu Rice Cooker",
        title: "Pepes Ayam Kemangi Rice Cooker",
        description:
            "Pepes ayam wangi kemangi tanpa kukusan besar—cukup taruh di sarangan rice cooker sambil menanak nasi!",
        servings: 2,
        cook_time_minutes: 35,
        image_url: "/images/pepes-ayam.jpg",
        visibility_status: "published",
        created_at: "2026-11-20T08:00:00Z",
        avg_rating: 4.9,
        review_count: 2,
        ingredients: [
            { id: "ing-11", qty: 250, unit: "gram", name: "dada atau paha ayam fillet, potong dadu" },
            { id: "ing-12", qty: 1, unit: "ikat", name: "daun kemangi, ambil daunnya" },
            { id: "ing-13", qty: 4, unit: "siung", name: "bawang merah, haluskan" },
            { id: "ing-14", qty: 2, unit: "siung", name: "bawang putih, haluskan" },
            { id: "ing-15", qty: 1, unit: "sdt", name: "kunyit bubuk" },
            { id: "ing-16", qty: 1, unit: "batang", name: "serai, memarkan" },
            { id: "ing-17", qty: 0.5, unit: "sdt", name: "garam dan kaldu jamur" },
            { id: "ing-18", qty: 2, unit: "lembar", name: "daun pisang atau aluminium foil" },
        ],
        steps: [
            {
                id: "step-11",
                step_number: 1,
                instruction:
                    "Aduk potongan ayam bersama bumbu halus, kunyit bubuk, garam, kaldu jamur, dan serai. Diamkan 10 menit agar meresap.",
            },
            {
                id: "step-12",
                step_number: 2,
                instruction:
                    "Tambahkan daun kemangi, lalu bungkus rapi menggunakan daun pisang atau aluminium foil.",
            },
            {
                id: "step-13",
                step_number: 3,
                instruction:
                    "Letakkan bungkusan di wadah kukusan rice cooker di atas beras yang sedang dimasak, atau kukus dengan 200 ml air selama 25 menit.",
            },
            {
                id: "step-14",
                step_number: 4,
                instruction:
                    "Angkat saat ayam matang empuk dan aroma kemangi keluar. Nikmati langsung dengan nasi hangat.",
            },
        ],
    },
    {
        id: "resep-nasi-goreng-telur-kosan",
        author_id: "user-member-1",
        author_name: "Raka Pratama",
        category_id: "cat-mie-nasi",
        category_name: "Mie & Nasi",
        title: "Nasi Goreng Telur Kosan",
        description:
            "Penyelamat nasi sisa semalam. Gurih kecap manis dan bawang putih geprek, siap dalam 12 menit tanpa ulekan.",
        servings: 1,
        cook_time_minutes: 12,
        image_url: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=80",
        visibility_status: "published",
        created_at: "2026-11-20T08:00:00Z",
        avg_rating: 4.7,
        review_count: 1,
        ingredients: [
            { id: "ing-21", qty: 1, unit: "piring", name: "nasi putih dingin" },
            { id: "ing-22", qty: 2, unit: "butir", name: "telur ayam" },
            { id: "ing-23", qty: 2, unit: "siung", name: "bawang putih, geprek cincang" },
            { id: "ing-24", qty: 1.5, unit: "sdm", name: "kecap manis" },
            { id: "ing-25", qty: 0.5, unit: "sdm", name: "saus sambal" },
            { id: "ing-26", qty: 0.5, unit: "sdt", name: "garam & lada bubuk" },
            { id: "ing-27", qty: 1, unit: "batang", name: "daun bawang, iris" },
        ],
        steps: [
            {
                id: "step-21",
                step_number: 1,
                instruction:
                    "Panaskan sedikit minyak, buat orak-arik 1 butir telur di wajan lalu sisihkan ke pinggir.",
            },
            {
                id: "step-22",
                step_number: 2,
                instruction: "Tumis bawang putih cincang hingga kecokelatan dan harum.",
            },
            {
                id: "step-23",
                step_number: 3,
                instruction:
                    "Masukkan nasi putih, kecap manis, saus sambal, garam, dan lada. Aduk dengan api besar 3–4 menit hingga nasi agak kering dan berasap.",
            },
            {
                id: "step-24",
                step_number: 4,
                instruction:
                    "Taburkan daun bawang, aduk sebentar, dan sajikan dengan 1 telur ceplok di atasnya.",
            },
        ],
    },
    {
        id: "resep-tempe-orek-manis-pedas",
        author_id: "user-member-2",
        author_name: "Siti Rahma",
        category_id: "cat-telur-tempe",
        category_name: "Telur & Tempe",
        title: "Tempe Orek Manis Pedas Tahan 3 Hari",
        description:
            "Lauk hemat satu papan tempe yang bisa jadi stok makan 3 hari di kulkas kos. Manis gurihnya pas!",
        servings: 3,
        cook_time_minutes: 20,
        image_url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80",
        visibility_status: "published",
        created_at: "2026-11-20T08:00:00Z",
        avg_rating: 4.6,
        review_count: 1,
        ingredients: [
            { id: "ing-31", qty: 1, unit: "papan", name: "tempe, potong korek api atau dadu kecil" },
            { id: "ing-32", qty: 4, unit: "siung", name: "bawang merah, iris" },
            { id: "ing-33", qty: 2, unit: "siung", name: "bawang putih, iris" },
            { id: "ing-34", qty: 4, unit: "buah", name: "cabai merah keriting, iris serong" },
            { id: "ing-35", qty: 3, unit: "sdm", name: "kecap manis" },
            { id: "ing-36", qty: 1, unit: "lembar", name: "daun salam" },
            { id: "ing-37", qty: 50, unit: "ml", name: "air" },
        ],
        steps: [
            {
                id: "step-31",
                step_number: 1,
                instruction:
                    "Goreng potongan tempe hingga setengah kering keemasan, angkat dan tiriskan.",
            },
            {
                id: "step-32",
                step_number: 2,
                instruction:
                    "Dengan sisa 2 sdm minyak, tumis bawang merah, bawang putih, cabai, dan daun salam hingga harum.",
            },
            {
                id: "step-33",
                step_number: 3,
                instruction:
                    "Tuang air dan kecap manis, masak hingga mengental dan berkaramel.",
            },
            {
                id: "step-34",
                step_number: 4,
                instruction:
                    "Masukkan tempe goreng, aduk cepat hingga bumbu melapisi rata dan kering.",
            },
        ],
    },
    {
        id: "resep-indomie-nyemek-keju",
        author_id: "user-member-1",
        author_name: "Raka Pratama",
        category_id: "cat-mie-nasi",
        category_name: "Mie & Nasi",
        title: "Mie Nyemek Kuah Susu & Telur",
        description:
            "Upgrade mie instan goreng jadi mie nyemek creamy pedas ala warmindo kekinian dalam 8 menit.",
        servings: 1,
        cook_time_minutes: 8,
        image_url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80",
        visibility_status: "published",
        created_at: "2026-11-20T08:00:00Z",
        avg_rating: 4.9,
        review_count: 1,
        ingredients: [
            { id: "ing-41", qty: 1, unit: "bungkus", name: "mie instan goreng" },
            { id: "ing-42", qty: 1, unit: "butir", name: "telur ayam" },
            { id: "ing-43", qty: 100, unit: "ml", name: "susu UHT full cream" },
            { id: "ing-44", qty: 100, unit: "ml", name: "air" },
            { id: "ing-45", qty: 1, unit: "lembar", name: "keju slice atau parut" },
            { id: "ing-46", qty: 2, unit: "buah", name: "cabai rawit, potong" },
            { id: "ing-47", qty: 2, unit: "lembar", name: "sawi hijau, potong" },
        ],
        steps: [
            {
                id: "step-41",
                step_number: 1,
                instruction:
                    "Didihkan air dan susu di panci kecil dengan api sedang-kecil agar susu tidak pecah.",
            },
            {
                id: "step-42",
                step_number: 2,
                instruction:
                    "Masukkan mie, sawi hijau, cabai rawit, dan semua bumbu mie instan.",
            },
            {
                id: "step-43",
                step_number: 3,
                instruction:
                    "Saat mie setengah matang, pecahkan telur dan aduk perlahan hingga kuah mengental creamy.",
            },
            {
                id: "step-44",
                step_number: 4,
                instruction: "Tambahkan keju di atasnya, tutup panci 30 detik, lalu sajikan.",
            },
        ],
    },
    {
        id: "resep-sup-telur-tomat",
        author_id: "user-member-2",
        author_name: "Siti Rahma",
        category_id: "cat-kuah-hangat",
        category_name: "Kuah Hangat",
        title: "Sup Telur Tomat 10 Menit",
        description:
            "Kuah asam-gurih menyegarkan dari tomat segar dan serabut telur. Cocok banget pas lagi flu atau hujan deras.",
        servings: 2,
        cook_time_minutes: 10,
        image_url: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=900&q=80",
        visibility_status: "published",
        created_at: "2026-11-20T08:00:00Z",
        avg_rating: 4.5,
        review_count: 1,
        ingredients: [
            { id: "ing-51", qty: 2, unit: "buah", name: "tomat merah matang, potong dadu" },
            { id: "ing-52", qty: 2, unit: "butir", name: "telur, kocok lepas" },
            { id: "ing-53", qty: 2, unit: "siung", name: "bawang putih, memarkan" },
            { id: "ing-54", qty: 500, unit: "ml", name: "air atau kaldu" },
            { id: "ing-55", qty: 1, unit: "sdt", name: "minyak wijen (opsional)" },
            { id: "ing-56", qty: 1, unit: "sdt", name: "garam, gula, dan lada secukupnya" },
        ],
        steps: [
            {
                id: "step-51",
                step_number: 1,
                instruction:
                    "Tumis bawang putih dan potongan tomat dengan sedikit minyak sampai tomat layu dan mengeluarkan sari.",
            },
            {
                id: "step-52",
                step_number: 2,
                instruction:
                    "Tuang air, bumbui dengan garam, sedikit gula, dan lada. Masak hingga mendidih.",
            },
            {
                id: "step-53",
                step_number: 3,
                instruction:
                    "Kecilkan api, tuang kocokan telur perlahan sambil diaduk memutar agar terbentuk serabut lembut.",
            },
            {
                id: "step-54",
                step_number: 4,
                instruction: "Matikan api, beri tetesan minyak wijen dan daun bawang. Sajikan hangat.",
            },
        ],
    },
    {
        id: "resep-telur-dadar-padang-mini",
        author_id: "user-member-1",
        author_name: "Raka Pratama",
        category_id: "cat-telur-tempe",
        category_name: "Telur & Tempe",
        title: "Telur Dadar Padang Tebal Anti Kempes",
        description:
            "Rahasia telur dadar tebal ala rumah makan Padang dengan tambahan tepung beras dan daun bawang melimpah.",
        servings: 2,
        cook_time_minutes: 15,
        image_url: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=80",
        visibility_status: "published",
        created_at: "2026-11-20T08:00:00Z",
        avg_rating: 4.8,
        review_count: 1,
        ingredients: [
            { id: "ing-61", qty: 3, unit: "butir", name: "telur ayam" },
            { id: "ing-62", qty: 2, unit: "sdm", name: "tepung beras atau terigu" },
            { id: "ing-63", qty: 2, unit: "batang", name: "daun bawang, iris halus" },
            { id: "ing-64", qty: 2, unit: "sdm", name: "cabai merah giling atau iris" },
            { id: "ing-65", qty: 3, unit: "siung", name: "bawang merah, cincang" },
            { id: "ing-66", qty: 0.5, unit: "sdt", name: "garam dan kaldu bubuk" },
        ],
        steps: [
            {
                id: "step-61",
                step_number: 1,
                instruction:
                    "Larutkan tepung dengan 2 sdm air agar tidak menggumpal, lalu kocok bersama telur, daun bawang, bawang merah, cabai, dan garam.",
            },
            {
                id: "step-62",
                step_number: 2,
                instruction:
                    "Panaskan wajan kecil dengan minyak agak banyak (sekitar 4 sdm) di api kecil.",
            },
            {
                id: "step-63",
                step_number: 3,
                instruction:
                    "Tuang adonan telur, tutup wajan selama 4 menit hingga bagian bawah kecokelatan.",
            },
            {
                id: "step-64",
                step_number: 4,
                instruction: "Balik perlahan dan masak sisi satunya 3 menit hingga matang merata.",
            },
        ],
    },
    {
        id: "resep-roti-bakar-pisang-cokelat",
        author_id: "user-member-2",
        author_name: "Siti Rahma",
        category_id: "cat-sarapan",
        category_name: "Sarapan & Camilan",
        title: "Roti Bakar Teflon Pisang Cokelat",
        description:
            "Sarapan manis atau camilan lembur tugas yang renyah di luar dan lumer di dalam, cukup pakai teflon.",
        servings: 1,
        cook_time_minutes: 7,
        image_url: "https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=900&q=80",
        visibility_status: "published",
        created_at: "2026-11-20T08:00:00Z",
        avg_rating: 4.7,
        review_count: 1,
        ingredients: [
            { id: "ing-71", qty: 2, unit: "lembar", name: "roti tawar" },
            { id: "ing-72", qty: 1, unit: "buah", name: "pisang kepok atau cavendish, iris" },
            { id: "ing-73", qty: 2, unit: "sdm", name: "meses cokelat atau selai cokelat" },
            { id: "ing-74", qty: 1, unit: "sdm", name: "margarin" },
        ],
        steps: [
            {
                id: "step-71",
                step_number: 1,
                instruction:
                    "Susun irisan pisang dan taburan meses di atas satu lembar roti tawar, lalu tutup dengan lembar lainnya.",
            },
            {
                id: "step-72",
                step_number: 2,
                instruction: "Oleskan margarin di sisi luar kedua permukaan roti.",
            },
            {
                id: "step-73",
                step_number: 3,
                instruction:
                    "Panggang di teflon api kecil sambil ditekan ringan dengan spatula selama 2 menit per sisi hingga keemasan.",
            },
        ],
    },
];

export const MOCK_REVIEWS: Review[] = [
    {
        id: "rev-1",
        recipe_id: "resep-tumis-kangkung-terasi",
        user_id: "user-member-2",
        user_name: "Siti Rahma",
        rating: 5,
        comment: "Beneran cuma 10 menit! Kangkungnya tetap hijau dan terasinya bikin nagih.",
        created_at: "2026-11-18T12:30:00Z",
    },
    {
        id: "rev-2",
        recipe_id: "resep-tumis-kangkung-terasi",
        user_id: "user-admin-1",
        user_name: "Admin Resepku",
        rating: 5,
        comment: "Menu wajib akhir bulan. Murah tapi rasanya kayak di warteg langganan.",
        created_at: "2026-11-20T18:10:00Z",
    },
    {
        id: "rev-3",
        recipe_id: "resep-pepes-ayam-kemangi",
        user_id: "user-member-1",
        user_name: "Raka Pratama",
        rating: 5,
        comment: "Praktis banget dimasak bareng nasi di rice cooker, hemat listrik kosan!",
        created_at: "2026-11-19T09:15:00Z",
    },
    {
        id: "rev-4",
        recipe_id: "resep-pepes-ayam-kemangi",
        user_id: "user-admin-1",
        user_name: "Admin Resepku",
        rating: 5,
        comment: "Aroma kemanginya sedap, ayamnya empuk banget.",
        created_at: "2026-11-21T14:00:00Z",
    },
    {
        id: "rev-5",
        recipe_id: "resep-nasi-goreng-telur-kosan",
        user_id: "user-member-2",
        user_name: "Siti Rahma",
        rating: 5,
        comment: "Nasi sisa semalam langsung habis tak bersisa.",
        created_at: "2026-11-22T07:45:00Z",
    },
    {
        id: "rev-6",
        recipe_id: "resep-tempe-orek-manis-pedas",
        user_id: "user-member-1",
        user_name: "Raka Pratama",
        rating: 5,
        comment: "Bikin sekalian buat stok 3 hari, mantap!",
        created_at: "2026-11-22T19:00:00Z",
    },
    {
        id: "rev-7",
        recipe_id: "resep-indomie-nyemek-keju",
        user_id: "user-member-2",
        user_name: "Siti Rahma",
        rating: 5,
        comment: "Kuah susunya bikin gurih banget, cocok buat begadang nugas.",
        created_at: "2026-11-23T22:15:00Z",
    },
    {
        id: "rev-8",
        recipe_id: "resep-sup-telur-tomat",
        user_id: "user-member-1",
        user_name: "Raka Pratama",
        rating: 4,
        comment: "Segar dan ringan di perut.",
        created_at: "2026-11-24T11:00:00Z",
    },
    {
        id: "rev-9",
        recipe_id: "resep-telur-dadar-padang-mini",
        user_id: "user-member-2",
        user_name: "Siti Rahma",
        rating: 5,
        comment: "Tebal beneran dan nggak kempes setelah dingin!",
        created_at: "2026-11-24T17:30:00Z",
    },
    {
        id: "rev-10",
        recipe_id: "resep-roti-bakar-pisang-cokelat",
        user_id: "user-member-1",
        user_name: "Raka Pratama",
        rating: 5,
        comment: "Sarapan 7 menit sebelum kuliah pagi, top.",
        created_at: "2026-11-25T06:40:00Z",
    },
];

export const MOCK_FAVORITE_IDS: string[] = [
    "resep-tumis-kangkung-terasi",
    "resep-pepes-ayam-kemangi",
    "resep-indomie-nyemek-keju",
];

export const MOCK_REPORTS: Report[] = [
    {
        id: "rep-1",
        reporter_id: "user-member-2",
        target_id: "resep-indomie-nyemek-keju",
        target_type: "recipe",
        reason: "Takaran susu 100 ml terasa terlalu banyak untuk 1 bungkus mie jika airnya juga 100 ml.",
        status: "pending",
    },
    {
        id: "rep-2",
        reporter_id: "user-member-1",
        target_id: "rev-8",
        target_type: "review",
        reason: "Komentar terlalu singkat, mohon dicek apakah spam.",
        status: "pending",
    },
];
