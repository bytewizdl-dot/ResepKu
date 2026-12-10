import { describe, expect, it } from "vitest";
import {
    adminUpdateCredentialsSchema,
    categorySchema,
    changeEmailSchema,
    changePasswordSchema,
    loginSchema,
    recipeSchema,
    registerSchema,
    reportSchema,
    reviewSchema,
    zodFieldErrors,
} from "../validation";

describe("Zod validation schemas", () => {
    it("loginSchema accepts valid credentials and rejects bad input", () => {
        expect(
            loginSchema.safeParse({ email: "sari@resepku.id", password: "Password123!" }).success
        ).toBe(true);
        const bad = loginSchema.safeParse({ email: "invalid", password: "" });
        expect(bad.success).toBe(false);
        if (!bad.success) {
            const errs = zodFieldErrors(bad.error);
            expect(errs.email).toBeDefined();
            expect(errs.password).toBeDefined();
        }
    });

    it("registerSchema enforces name >= 2, valid email, password >= 6", () => {
        expect(
            registerSchema.safeParse({
                name: "Sari Rahma",
                email: "sari@resepku.id",
                password: "Password123!",
            }).success
        ).toBe(true);
        expect(
            registerSchema.safeParse({ name: "S", email: "bad", password: "123" }).success
        ).toBe(false);
    });

    it("recipeSchema enforces positive servings, cook_time, >= 1 ingredient & step", () => {
        const valid = {
            title: "Tumis Kangkung Terasi",
            description: "Tumisan cepat 10 menit anak kos.",
            category_id: "cat-1",
            servings: 2,
            cook_time_minutes: 10,
            image_url: "",
            ingredients: [{ qty: 1, unit: "ikat", name: "kangkung" }],
            steps: [{ step_number: 1, instruction: "Tumis hingga layu." }],
        };
        expect(recipeSchema.safeParse(valid).success).toBe(true);
        expect(recipeSchema.safeParse({ ...valid, servings: 0 }).success).toBe(false);
        expect(recipeSchema.safeParse({ ...valid, cook_time_minutes: -1 }).success).toBe(false);
        expect(recipeSchema.safeParse({ ...valid, ingredients: [] }).success).toBe(false);
        expect(recipeSchema.safeParse({ ...valid, steps: [] }).success).toBe(false);
        expect(
            recipeSchema.safeParse({ ...valid, image_url: "not-a-url" }).success
        ).toBe(false);
    });

    it("reviewSchema enforces rating 1..5 and comment >= 3 chars", () => {
        expect(reviewSchema.safeParse({ rating: 5, comment: "Mantap sekali!" }).success).toBe(true);
        expect(reviewSchema.safeParse({ rating: 0, comment: "Mantap sekali!" }).success).toBe(false);
        expect(reviewSchema.safeParse({ rating: 6, comment: "Mantap sekali!" }).success).toBe(false);
        expect(reviewSchema.safeParse({ rating: 4, comment: "ok" }).success).toBe(false);
    });

    it("reportSchema validates target_type enum and reason length", () => {
        expect(
            reportSchema.safeParse({
                target_id: "id-1",
                target_type: "recipe",
                reason: "Informasi bahan keliru.",
            }).success
        ).toBe(true);
        expect(
            reportSchema.safeParse({
                target_id: "rev-1",
                target_type: "review",
                reason: "Ulasan mengandung kata kasar.",
            }).success
        ).toBe(true);
        expect(
            reportSchema.safeParse({
                target_id: "id-1",
                target_type: "user",
                reason: "Spam",
            }).success
        ).toBe(false);
    });

    it("categorySchema enforces name >= 2 and description >= 5", () => {
        expect(
            categorySchema.safeParse({
                name: "Menu Anak Kos",
                description: "Masakan cepat dan hemat.",
            }).success
        ).toBe(true);
        expect(
            categorySchema.safeParse({ name: "A", description: "123" }).success
        ).toBe(false);
    });

    it("account management schemas validate email, password, and admin updates", () => {
        expect(
            changeEmailSchema.safeParse({
                email: "baru@resepku.id",
                current_password: "Password123!",
            }).success
        ).toBe(true);
        expect(
            changeEmailSchema.safeParse({ email: "invalid", current_password: "" }).success
        ).toBe(false);

        expect(
            changePasswordSchema.safeParse({
                current_password: "Password123!",
                new_password: "NewPassword123!",
                confirm_password: "NewPassword123!",
            }).success
        ).toBe(true);
        expect(
            changePasswordSchema.safeParse({
                current_password: "Password123!",
                new_password: "NewPassword123!",
                confirm_password: "DifferentPassword!",
            }).success
        ).toBe(false);

        expect(
            adminUpdateCredentialsSchema.safeParse({
                email: "member.baru@resepku.id",
                password: "",
            }).success
        ).toBe(true);
        expect(
            adminUpdateCredentialsSchema.safeParse({ email: "", password: "" }).success
        ).toBe(false);
    });
});
