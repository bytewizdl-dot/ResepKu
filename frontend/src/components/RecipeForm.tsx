"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, createRecipe, getCategories, updateRecipe } from "@/lib/api";
import { recipeSchema, zodFieldErrors } from "@/lib/validation";
import type { Category, Recipe, RecipeInput } from "@/types";

interface RecipeFormProps {
    initialRecipe?: Recipe;
}

interface IngredientRow {
    qty: string;
    unit: string;
    name: string;
}

interface StepRow {
    instruction: string;
}

export function RecipeForm({ initialRecipe }: RecipeFormProps) {
    const router = useRouter();
    const isEdit = Boolean(initialRecipe);

    const [categories, setCategories] = useState<Category[]>([]);
    const [title, setTitle] = useState(initialRecipe?.title ?? "");
    const [description, setDescription] = useState(initialRecipe?.description ?? "");
    const [categoryId, setCategoryId] = useState(initialRecipe?.category_id ?? "");
    const [servings, setServings] = useState(String(initialRecipe?.servings ?? 2));
    const [cookTime, setCookTime] = useState(
        String(initialRecipe?.cook_time_minutes ?? 15)
    );
    const [imageUrl, setImageUrl] = useState(initialRecipe?.image_url ?? "");

    const [ingredients, setIngredients] = useState<IngredientRow[]>(
        initialRecipe?.ingredients.length
            ? initialRecipe.ingredients.map((i) => ({
                  qty: String(i.qty),
                  unit: i.unit,
                  name: i.name,
              }))
            : [{ qty: "1", unit: "buah", name: "" }]
    );

    const [steps, setSteps] = useState<StepRow[]>(
        initialRecipe?.steps.length
            ? initialRecipe.steps.map((s) => ({ instruction: s.instruction }))
            : [{ instruction: "" }]
    );

    const [submitting, setSubmitting] = useState(false);
    const submitLockRef = useRef(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [apiError, setApiError] = useState<string | null>(null);

    useEffect(() => {
        void getCategories().then((cats) => {
            setCategories(cats);
            if (!categoryId && cats.length > 0) {
                setCategoryId(cats[0].id);
            }
        });
    }, [categoryId]);

    const addIngredient = () => {
        setIngredients((prev) => [...prev, { qty: "1", unit: "sdm", name: "" }]);
    };

    const removeIngredient = (idx: number) => {
        if (ingredients.length <= 1) return;
        setIngredients((prev) => prev.filter((_, i) => i !== idx));
    };

    const updateIngredient = (
        idx: number,
        field: keyof IngredientRow,
        value: string
    ) => {
        setIngredients((prev) =>
            prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
        );
    };

    const addStep = () => {
        setSteps((prev) => [...prev, { instruction: "" }]);
    };

    const removeStep = (idx: number) => {
        if (steps.length <= 1) return;
        setSteps((prev) => prev.filter((_, i) => i !== idx));
    };

    const updateStep = (idx: number, value: string) => {
        setSteps((prev) =>
            prev.map((row, i) => (i === idx ? { instruction: value } : row))
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitLockRef.current || submitting) return;
        setApiError(null);

        const rawPayload = {
            title: title.trim(),
            description: description.trim(),
            category_id: categoryId,
            servings: Number(servings),
            cook_time_minutes: Number(cookTime),
            image_url: imageUrl.trim() || "",
            ingredients: ingredients.map((i) => ({
                qty: Number(i.qty),
                unit: i.unit.trim(),
                name: i.name.trim(),
            })),
            steps: steps.map((s, idx) => ({
                step_number: idx + 1,
                instruction: s.instruction.trim(),
            })),
        };

        const parsed = recipeSchema.safeParse(rawPayload);
        if (!parsed.success) {
            setErrors(zodFieldErrors(parsed.error));
            toast.error("Periksa kembali data resep yang masih kurang tepat.");
            return;
        }
        setErrors({});

        const payload: RecipeInput = {
            title: parsed.data.title,
            description: parsed.data.description,
            category_id: parsed.data.category_id,
            servings: parsed.data.servings,
            cook_time_minutes: parsed.data.cook_time_minutes,
            image_url: parsed.data.image_url || undefined,
            ingredients: parsed.data.ingredients,
            steps: parsed.data.steps,
        };

        submitLockRef.current = true;
        setSubmitting(true);
        try {
            if (isEdit && initialRecipe) {
                const updated = await updateRecipe(initialRecipe.id, payload);
                if (updated.visibility_status === "pending" && initialRecipe.visibility_status === "rejected") {
                    toast.success("Resep diperbarui dan diajukan ulang untuk moderasi admin!");
                } else {
                    toast.success("Resep berhasil diperbarui!");
                }
                router.push(`/recipes/${updated.id}`);
            } else {
                const created = await createRecipe(payload);
                if (created.visibility_status === "pending") {
                    toast.success("Resep dikirim untuk moderasi admin! Cek notifikasi untuk status verifikasi.");
                } else {
                    toast.success("Resep baru berhasil dipublikasikan!");
                }
                router.push(`/recipes/${created.id}`);
            }
        } catch (err) {
            submitLockRef.current = false;
            setSubmitting(false);
            if (err instanceof ApiError && err.status === 401) {
                const currentPath = isEdit && initialRecipe ? `/recipes/${initialRecipe.id}/edit` : "/recipes/new";
                router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
                return;
            }
            const msg = err instanceof Error ? err.message : "Gagal menyimpan resep.";
            setApiError(msg);
            toast.error(msg);
        }
    };

    return (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-8">
            {apiError && (
                <div
                    role="alert"
                    className="border-2 border-destructive bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive"
                >
                    {apiError}
                </div>
            )}
            {/* Basic Info */}
            <div className="space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm">
                <h2 className="font-display text-lg font-black uppercase">
                    Informasi Utama
                </h2>

                <div className="space-y-1.5">
                    <Label htmlFor="recipe-title" className="font-bold">
                        Judul Resep
                    </Label>
                    <Input
                        id="recipe-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Contoh: Telur Ceplok Kecap Pedas"
                        className="rounded-xl border border-[#DCD6CA]"
                    />
                    {errors.title && (
                        <p className="text-xs font-semibold text-destructive">{errors.title}</p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="recipe-desc" className="font-bold">
                        Deskripsi Singkat
                    </Label>
                    <Textarea
                        id="recipe-desc"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Ceritakan singkat kenapa menu ini cocok buat anak kos..."
                        rows={3}
                        className="rounded-xl border border-[#DCD6CA]"
                    />
                    {errors.description && (
                        <p className="text-xs font-semibold text-destructive">{errors.description}</p>
                    )}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="recipe-category" className="font-bold">
                            Kategori
                        </Label>
                        <select
                            id="recipe-category"
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="flex h-10 w-full rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50 px-3 text-sm font-medium focus:outline-none"
                        >
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                        {errors.category_id && (
                            <p className="text-xs font-semibold text-destructive">{errors.category_id}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="recipe-servings" className="font-bold">
                            Porsi
                        </Label>
                        <Input
                            id="recipe-servings"
                            type="number"
                            min={1}
                            value={servings}
                            onChange={(e) => setServings(e.target.value)}
                            className="rounded-xl border border-[#DCD6CA]"
                        />
                        {errors.servings && (
                            <p className="text-xs font-semibold text-destructive">{errors.servings}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="recipe-time" className="font-bold">
                            Waktu Masak (Menit)
                        </Label>
                        <Input
                            id="recipe-time"
                            type="number"
                            min={1}
                            value={cookTime}
                            onChange={(e) => setCookTime(e.target.value)}
                            className="rounded-xl border border-[#DCD6CA]"
                        />
                        {errors.cook_time_minutes && (
                            <p className="text-xs font-semibold text-destructive">{errors.cook_time_minutes}</p>
                        )}
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="recipe-image" className="font-bold">
                        URL Gambar (Opsional)
                    </Label>
                    <Input
                        id="recipe-image"
                        type="text"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="Kosongkan untuk memakai ilustrasi otomatis"
                        className="rounded-xl border border-[#DCD6CA]"
                    />
                    {errors.image_url && (
                        <p className="text-xs font-semibold text-destructive">{errors.image_url}</p>
                    )}
                </div>
            </div>

            {/* Dynamic Ingredients */}
            <div className="space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-black uppercase">
                        Daftar Bahan
                    </h2>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addIngredient}
                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                    >
                        <Plus className="h-4 w-4" />
                        Tambah Bahan
                    </Button>
                </div>

                <div className="space-y-3">
                    {ingredients.map((row, idx) => (
                        <div
                            key={idx}
                            className="grid grid-cols-12 items-center gap-2"
                        >
                            <Input
                                type="number"
                                step="any"
                                min="0.1"
                                value={row.qty}
                                onChange={(e) =>
                                    updateIngredient(idx, "qty", e.target.value)
                                }
                                placeholder="Qty"
                                aria-label={`Jumlah bahan ${idx + 1}`}
                                className="col-span-3 rounded-xl border border-[#DCD6CA] sm:col-span-2"
                            />
                            <Input
                                value={row.unit}
                                onChange={(e) =>
                                    updateIngredient(idx, "unit", e.target.value)
                                }
                                placeholder="Satuan"
                                aria-label={`Satuan bahan ${idx + 1}`}
                                className="col-span-4 rounded-xl border border-[#DCD6CA] sm:col-span-3"
                            />
                            <Input
                                value={row.name}
                                onChange={(e) =>
                                    updateIngredient(idx, "name", e.target.value)
                                }
                                placeholder="Nama bahan (misal: bawang putih)"
                                aria-label={`Nama bahan ${idx + 1}`}
                                className="col-span-4 rounded-xl border border-[#DCD6CA] sm:col-span-6"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={ingredients.length <= 1}
                                onClick={() => removeIngredient(idx)}
                                aria-label={`Hapus bahan ${idx + 1}`}
                                className="col-span-1 text-destructive hover:bg-destructive/10"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Dynamic Numbered Steps */}
            <div className="space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-black uppercase">
                        Langkah Memasak
                    </h2>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addStep}
                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                    >
                        <Plus className="h-4 w-4" />
                        Tambah Langkah
                    </Button>
                </div>

                <div className="space-y-3">
                    {steps.map((row, idx) => (
                        <div key={idx} className="flex items-start gap-3">
                            <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#DCD6CA] bg-primary font-display text-xs font-black">
                                {idx + 1}
                            </span>
                            <Textarea
                                value={row.instruction}
                                onChange={(e) => updateStep(idx, e.target.value)}
                                placeholder={`Tuliskan langkah ke-${idx + 1}...`}
                                rows={2}
                                className="flex-1 rounded-xl border border-[#DCD6CA]"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={steps.length <= 1}
                                onClick={() => removeStep(idx)}
                                aria-label={`Hapus langkah ${idx + 1}`}
                                className="mt-1 text-destructive hover:bg-destructive/10"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex justify-end gap-3">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.back()}
                    className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                >
                    Batal
                </Button>
                <Button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl border border-[#DCD6CA] bg-primary px-8 font-display text-xs font-black uppercase text-foreground shadow-[3px_3px_0_0_hsl(var(--ink))] hover:bg-primary/90"
                >
                    {submitting
                        ? "Menyimpan..."
                        : isEdit
                          ? "Simpan Perubahan"
                          : "Publikasikan Resep"}
                </Button>
            </div>
        </form>
    );
}
