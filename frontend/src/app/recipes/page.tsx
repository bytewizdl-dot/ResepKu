"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    Clock,
    RotateCcw,
    Search,
    UtensilsCrossed,
} from "lucide-react";
import { RecipeCard } from "@/components/RecipeCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategories, getRecipes } from "@/lib/api";
import type { Category, Recipe } from "@/types";

const TIME_FILTERS = [
    { label: "Semua Waktu", value: "" },
    { label: "≤ 15 Menit", value: "15" },
    { label: "≤ 30 Menit", value: "30" },
    { label: "≤ 60 Menit", value: "60" },
];

const PAGE_LIMIT = 6;

function RecipesExplorerContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const initialQ = searchParams.get("q") ?? "";
    const initialCategory = searchParams.get("category") ?? "";
    const initialMaxTime = searchParams.get("max_time") ?? "";
    const initialPage = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

    const [keyword, setKeyword] = useState(initialQ);
    const [category, setCategory] = useState(initialCategory);
    const [maxTime, setMaxTime] = useState(initialMaxTime);
    const [page, setPage] = useState(initialPage);

    const [categories, setCategories] = useState<Category[]>([]);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const syncUrl = useCallback(
        (nextQ: string, nextCat: string, nextTime: string, nextPage: number) => {
            const params = new URLSearchParams();
            if (nextQ.trim()) params.set("q", nextQ.trim());
            if (nextCat) params.set("category", nextCat);
            if (nextTime) params.set("max_time", nextTime);
            if (nextPage > 1) params.set("page", String(nextPage));
            const qs = params.toString();
            router.replace(`/recipes${qs ? `?${qs}` : ""}`, { scroll: false });
        },
        [router]
    );

    const loadData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [cats, res] = await Promise.all([
                getCategories(),
                getRecipes({
                    q: keyword.trim() || undefined,
                    category: category || undefined,
                    max_time: maxTime ? Number(maxTime) : undefined,
                    page,
                    limit: PAGE_LIMIT,
                }),
            ]);
            setCategories(cats);
            setRecipes(res.data);
            setTotal(res.meta.total);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Gagal memuat daftar resep. Silakan coba lagi."
            );
        } finally {
            setLoading(false);
        }
    }, [keyword, category, maxTime, page]);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setPage(1);
        syncUrl(keyword, category, maxTime, 1);
    };

    const handleCategoryChange = (nextCat: string) => {
        setCategory(nextCat);
        setPage(1);
        syncUrl(keyword, nextCat, maxTime, 1);
    };

    const handleTimeChange = (nextTime: string) => {
        setMaxTime(nextTime);
        setPage(1);
        syncUrl(keyword, category, nextTime, 1);
    };

    const handleReset = () => {
        setKeyword("");
        setCategory("");
        setMaxTime("");
        setPage(1);
        syncUrl("", "", "", 1);
    };

    const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

    return (
        <div className="container mx-auto px-4 py-10">
            {/* Header */}
            <div className="border-b border-[#E7E2D8] pb-6">
                <p className="bb-eyebrow">Katalog Resep Anak Kos</p>
                <h1 className="bb-heading mt-1 text-3xl sm:text-4xl">
                    <span className="bb-underline">Jelajah &amp; Pencarian</span>
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
                    Filter berdasarkan bahan, kategori masakan, atau batas waktu memasak.
                </p>
            </div>

            {/* Filters Bar */}
            <div className="mt-6 space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-5 shadow-sm">
                <form
                    onSubmit={handleSearchSubmit}
                    className="flex flex-col gap-3 sm:flex-row"
                >
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="search"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            placeholder="Cari judul resep atau bahan (misal: tempe, telur)..."
                            aria-label="Kata kunci resep"
                            className="h-11 rounded-xl border-[#DCD6CA] pl-10"
                        />
                    </div>
                    <Button
                        type="submit"
                        className="h-11 rounded-xl bg-primary px-6 font-display text-xs font-extrabold uppercase tracking-wide text-foreground shadow-xs hover:bg-primary/90"
                    >
                        Terapkan
                    </Button>
                </form>

                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    {/* Category Filter */}
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                            Kategori:
                        </span>
                        <button
                            type="button"
                            onClick={() => handleCategoryChange("")}
                            className={`rounded-full border px-3.5 py-1.5 font-display text-xs font-extrabold uppercase transition-colors ${
                                category === ""
                                    ? "border-foreground bg-foreground text-white"
                                    : "border-[#E7E2D8] bg-[#FAF8F5] text-foreground hover:border-amber-300 hover:bg-amber-50"
                            }`}
                        >
                            Semua
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => handleCategoryChange(cat.id)}
                                className={`rounded-full border px-3.5 py-1.5 font-display text-xs font-extrabold uppercase transition-colors ${
                                    category === cat.id
                                        ? "border-amber-400 bg-primary text-foreground shadow-xs"
                                        : "border-[#E7E2D8] bg-[#FAF8F5] text-foreground hover:border-amber-300 hover:bg-amber-50"
                                }`}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>

                    {/* Max Cook Time Filter */}
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" />
                            Waktu:
                        </span>
                        {TIME_FILTERS.map((tf) => (
                            <button
                                key={tf.label}
                                type="button"
                                onClick={() => handleTimeChange(tf.value)}
                                className={`rounded-full border px-3.5 py-1.5 font-display text-xs font-extrabold uppercase transition-colors ${
                                    maxTime === tf.value
                                        ? "border-foreground bg-foreground text-white"
                                        : "border-[#E7E2D8] bg-[#FAF8F5] text-foreground hover:border-amber-300 hover:bg-amber-50"
                                }`}
                            >
                                {tf.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Status Summary */}
            {!loading && !error && (
                <div className="mt-6 flex items-center justify-between text-sm font-semibold text-muted-foreground">
                    <span>
                        Menampilkan <strong className="text-foreground">{recipes.length}</strong>{" "}
                        dari <strong className="text-foreground">{total}</strong> resep
                    </span>
                    {(keyword || category || maxTime) && (
                        <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex items-center gap-1 font-display text-xs font-extrabold uppercase text-foreground underline decoration-primary decoration-2 underline-offset-4"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reset Filter
                        </button>
                    )}
                </div>
            )}

            {/* Loading State */}
            {loading && (
                <div
                    aria-label="Memuat resep"
                    className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
                >
                    {[1, 2, 3, 4, 5, 6].map((idx) => (
                        <div
                            key={idx}
                            className="border-2 border-foreground bg-white p-4"
                        >
                            <Skeleton className="aspect-[4/3] w-full" />
                            <Skeleton className="mt-4 h-6 w-3/4" />
                            <Skeleton className="mt-2 h-4 w-full" />
                            <Skeleton className="mt-4 h-4 w-1/2" />
                        </div>
                    ))}
                </div>
            )}

            {/* Error State */}
            {!loading && error && (
                <div className="mt-8 border-2 border-destructive bg-destructive/5 p-8 text-center">
                    <AlertTriangle className="mx-auto h-10 w-10 text-destructive" />
                    <h2 className="mt-3 font-display text-xl font-black uppercase text-foreground">
                        Terjadi Kesalahan
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                        {error}
                    </p>
                    <Button
                        onClick={() => void loadData()}
                        className="mt-5 border-2 border-foreground bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                    >
                        Coba Lagi
                    </Button>
                </div>
            )}

            {/* Empty State */}
            {!loading && !error && recipes.length === 0 && (
                <div className="mt-8 border-2 border-foreground bg-muted/40 p-10 text-center">
                    <UtensilsCrossed className="mx-auto h-10 w-10 text-muted-foreground" />
                    <h2 className="mt-3 font-display text-xl font-black uppercase text-foreground">
                        Resep Tidak Ditemukan
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                        Tidak ada resep yang cocok dengan kata kunci atau filter yang dipilih.
                    </p>
                    <Button
                        onClick={handleReset}
                        variant="outline"
                        className="mt-5 border-2 border-foreground font-display text-xs font-extrabold uppercase"
                    >
                        <RotateCcw className="h-4 w-4" />
                        Reset Semua Filter
                    </Button>
                </div>
            )}

            {/* Recipe Grid + Pagination */}
            {!loading && !error && recipes.length > 0 && (
                <>
                    <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {recipes.map((recipe) => (
                            <RecipeCard key={recipe.id} recipe={recipe} />
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="mt-10 flex items-center justify-center gap-3">
                            <Button
                                variant="outline"
                                disabled={page <= 1}
                                onClick={() => {
                                    const next = Math.max(1, page - 1);
                                    setPage(next);
                                    syncUrl(keyword, category, maxTime, next);
                                }}
                                className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                            >
                                <ChevronLeft className="h-4 w-4" />
                                Sebelumnya
                            </Button>
                            <span className="font-display text-xs font-extrabold uppercase">
                                Halaman {page} dari {totalPages}
                            </span>
                            <Button
                                variant="outline"
                                disabled={page >= totalPages}
                                onClick={() => {
                                    const next = Math.min(totalPages, page + 1);
                                    setPage(next);
                                    syncUrl(keyword, category, maxTime, next);
                                }}
                                className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                            >
                                Berikutnya
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default function RecipesPage() {
    return (
        <Suspense
            fallback={
                <div className="container mx-auto px-4 py-10">
                    <Skeleton className="h-12 w-64" />
                    <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {[1, 2, 3].map((i) => (
                            <Skeleton key={i} className="aspect-[4/3] w-full" />
                        ))}
                    </div>
                </div>
            }
        >
            <RecipesExplorerContent />
        </Suspense>
    );
}
