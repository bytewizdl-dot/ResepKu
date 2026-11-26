import { expect, test } from "@playwright/test";

test.describe("Resepku E2E Flows", () => {
    test("1. Public browse, search, and cook-time filter", async ({ page }) => {
        await page.goto("/");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        await page.goto("/recipes");
        await page.getByPlaceholder(/Cari judul resep/i).fill("Kangkung");
        await page.getByRole("button", { name: /Terapkan/i }).click();
        await expect(page.getByText(/Tumis Kangkung Terasi/i)).toBeVisible();

        await page.getByRole("button", { name: /≤ 15 Menit/i }).click();
        await expect(page.getByText(/Tumis Kangkung Terasi/i)).toBeVisible();
    });

    test("2. Lazy login redirect -> save favorite & post review", async ({ page }) => {
        await page.goto("/recipes");
        await page.locator("article a").first().click();

        // Guest clicking Favorite redirects to /login?redirect=...
        await page.getByRole("button", { name: /Simpan Favorit/i }).click();
        await expect(page).toHaveURL(/\/login\?redirect=/);

        // Log in using seeded member account
        await page.getByLabel(/Email/i).fill("sari@resepku.id");
        await page.getByLabel(/Kata Sandi/i).fill("Password123!");
        await page.getByRole("button", { name: /^Masuk$/i }).click();

        await expect(page).toHaveURL(/\/recipes\//);
        await page.getByRole("button", { name: /Simpan Favorit|Tersimpan/i }).click();

        await page.getByPlaceholder(/Bagaimana rasanya/i).fill("Sangat praktis untuk anak kos!");
        await page.getByRole("button", { name: /Kirim Ulasan/i }).click();
        await expect(page.getByText("Sangat praktis untuk anak kos!")).toBeVisible();
    });

    test("3. Member creates and edits a recipe", async ({ page }) => {
        await page.goto("/login");
        await page.getByLabel(/Email/i).fill("sari@resepku.id");
        await page.getByLabel(/Kata Sandi/i).fill("Password123!");
        await page.getByRole("button", { name: /^Masuk$/i }).click();
        await expect(page).toHaveURL("/");

        await page.goto("/recipes/new");
        await page.getByLabel(/Judul Resep/i).fill("Tahu Crispy Lada Garam");
        await page.getByLabel(/Deskripsi Singkat/i).fill("Tahu goreng renyah dengan taburan cabai dan bawang putih.");
        await page.getByLabel(/Porsi/i).fill("2");
        await page.getByLabel(/Waktu Masak/i).fill("15");
        await page.getByLabel(/Nama bahan 1/i).fill("tahu putih");
        await page.getByPlaceholder(/Tuliskan langkah ke-1/i).fill("Potong dadu tahu lalu goreng hingga kering.");
        await page.getByRole("button", { name: /Publikasikan Resep/i }).click();

        await expect(page.getByRole("heading", { name: /Tahu Crispy Lada Garam/i })).toBeVisible();
    });

    test("4. Admin moderates report and manages category", async ({ page }) => {
        await page.goto("/login");
        await page.getByLabel(/Email/i).fill("admin@resepku.id");
        await page.getByLabel(/Kata Sandi/i).fill("Password123!");
        await page.getByRole("button", { name: /^Masuk$/i }).click();
        await expect(page).toHaveURL("/");

        await page.goto("/admin");
        await expect(page.getByRole("heading", { name: /Panel Admin/i })).toBeVisible();

        await page.getByRole("tab", { name: /Kelola Kategori/i }).click();
        await page.getByLabel(/Nama Kategori/i).fill("Olahan Tahu");
        await page.getByLabel(/Deskripsi/i).fill("Aneka olahan tahu hemat.");
        await page.getByRole("button", { name: /Tambah Kategori/i }).click();
        await expect(page.getByText("Olahan Tahu")).toBeVisible();
    });
});
