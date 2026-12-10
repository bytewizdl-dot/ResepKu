import { z } from "zod";

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
    email: z
        .string()
        .min(1, "Email wajib diisi.")
        .email("Format email tidak valid."),
    password: z
        .string()
        .min(1, "Kata sandi wajib diisi."),
});
export type LoginForm = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
    name: z
        .string()
        .min(2, "Nama minimal 2 karakter.")
        .max(100, "Nama terlalu panjang."),
    email: z
        .string()
        .min(1, "Email wajib diisi.")
        .email("Format email tidak valid."),
    password: z
        .string()
        .min(6, "Kata sandi minimal 6 karakter.")
        .max(72, "Kata sandi terlalu panjang."),
});
export type RegisterForm = z.infer<typeof registerSchema>;

// ---------------------------------------------------------------------------
// Recipe
// ---------------------------------------------------------------------------

const ingredientRowSchema = z.object({
    qty: z.coerce.number().positive("Jumlah harus > 0."),
    unit: z.string().min(1, "Satuan wajib diisi."),
    name: z.string().min(1, "Nama bahan wajib diisi."),
});

const stepRowSchema = z.object({
    step_number: z.coerce.number().int().positive(),
    instruction: z.string().min(1, "Instruksi langkah wajib diisi."),
});

export const recipeSchema = z.object({
    title: z
        .string()
        .min(3, "Judul resep minimal 3 karakter.")
        .max(200, "Judul terlalu panjang."),
    description: z
        .string()
        .min(10, "Deskripsi minimal 10 karakter.")
        .max(2000, "Deskripsi terlalu panjang."),
    category_id: z.string().min(1, "Kategori wajib dipilih."),
    servings: z.coerce
        .number()
        .int("Porsi harus bilangan bulat.")
        .positive("Porsi harus > 0."),
    cook_time_minutes: z.coerce
        .number()
        .int("Waktu masak harus bilangan bulat.")
        .positive("Waktu masak harus > 0 menit."),
    image_url: z.string().url("URL gambar tidak valid.").optional().or(z.literal("")),
    ingredients: z
        .array(ingredientRowSchema)
        .min(1, "Minimal 1 bahan diperlukan."),
    steps: z
        .array(stepRowSchema)
        .min(1, "Minimal 1 langkah memasak diperlukan."),
});
export type RecipeForm = z.infer<typeof recipeSchema>;

// ---------------------------------------------------------------------------
// Review
// ---------------------------------------------------------------------------

export const reviewSchema = z.object({
    rating: z.coerce
        .number()
        .int()
        .min(1, "Rating minimal 1 bintang.")
        .max(5, "Rating maksimal 5 bintang."),
    comment: z
        .string()
        .min(3, "Ulasan minimal 3 karakter.")
        .max(1000, "Ulasan terlalu panjang."),
});
export type ReviewForm = z.infer<typeof reviewSchema>;

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

export const reportSchema = z.object({
    target_id: z.string().min(1),
    target_type: z.enum(["recipe", "review"]),
    reason: z
        .string()
        .min(5, "Alasan laporan minimal 5 karakter.")
        .max(1000, "Alasan terlalu panjang."),
});
export type ReportForm = z.infer<typeof reportSchema>;

// ---------------------------------------------------------------------------
// Category (Admin)
// ---------------------------------------------------------------------------

export const categorySchema = z.object({
    name: z
        .string()
        .min(2, "Nama kategori minimal 2 karakter.")
        .max(100, "Nama terlalu panjang."),
    description: z
        .string()
        .min(5, "Deskripsi minimal 5 karakter.")
        .max(500, "Deskripsi terlalu panjang."),
});
export type CategoryForm = z.infer<typeof categorySchema>;

// ---------------------------------------------------------------------------
// Account Management
// ---------------------------------------------------------------------------

export const changeEmailSchema = z.object({
    email: z
        .string()
        .min(1, "Email baru wajib diisi.")
        .email("Format email tidak valid."),
    current_password: z
        .string()
        .min(1, "Password saat ini wajib diisi."),
});
export type ChangeEmailForm = z.infer<typeof changeEmailSchema>;

export const changePasswordSchema = z
    .object({
        current_password: z
            .string()
            .min(1, "Password saat ini wajib diisi."),
        new_password: z
            .string()
            .min(6, "Password baru minimal 6 karakter.")
            .max(72, "Password baru terlalu panjang."),
        confirm_password: z
            .string()
            .min(1, "Konfirmasi password wajib diisi."),
    })
    .refine((data) => data.new_password === data.confirm_password, {
        message: "Konfirmasi password tidak cocok.",
        path: ["confirm_password"],
    });
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

export const adminUpdateCredentialsSchema = z
    .object({
        email: z
            .string()
            .trim()
            .email("Format email tidak valid.")
            .optional()
            .or(z.literal("")),
        password: z
            .string()
            .min(6, "Password baru minimal 6 karakter.")
            .max(72, "Password baru terlalu panjang.")
            .optional()
            .or(z.literal("")),
    })
    .refine((data) => Boolean(data.email?.trim() || data.password), {
        message: "Isi minimal email baru atau password baru.",
        path: ["email"],
    });
export type AdminUpdateCredentialsForm = z.infer<typeof adminUpdateCredentialsSchema>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Extract first error message per field from ZodError */
export function zodFieldErrors(err: z.ZodError): Record<string, string> {
    const result: Record<string, string> = {};
    for (const issue of err.issues) {
        const key = issue.path.join(".");
        if (!result[key]) {
            result[key] = issue.message;
        }
    }
    return result;
}
