"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Search, Sparkles } from "lucide-react";
import { RecipeCard } from "@/components/RecipeCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategories, getRecipes } from "@/lib/api";
import type { Category, Recipe } from "@/types";

export default function HomePage() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [categories, setCategories] = useState<Category[]>([]);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [totalRecipes, setTotalRecipes] = useState<number>(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        async function load() {
            setLoading(true);
            try {
                const [cats, recs] = await Promise.all([
                    getCategories(),
                    getRecipes({ page: 1, limit: 6 }),
                ]);
                if (!active) return;
                setCategories(cats);
                setRecipes(recs.data);
                setTotalRecipes(recs.meta.total);
            } finally {
                if (active) setLoading(false);
            }
        }
        void load();
        return () => {
            active = false;
        };
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = searchQuery.trim();
        if (trimmed) {
            router.push(`/recipes?q=${encodeURIComponent(trimmed)}`);
        } else {
            router.push("/recipes");
        }
    };

    return (
        <div>
            {/* Yellow Doodle Hero */}
            <section className="bb-doodle border-b-2 border-foreground">
                <div className="container mx-auto px-4 py-12 md:py-16">
                    <div className="mx-auto max-w-3xl text-center">
                        <span className="bb-eyebrow inline-block rounded-full border border-[#E7E2D8] bg-white/95 px-3.5 py-1 text-foreground shadow-sm">
                            Edisi Anak Kos • Hemat &amp; Praktis
                        </span>
                        <h1 className="mt-4 font-display text-3xl font-black uppercase leading-[1.05] tracking-tight text-foreground sm:text-5xl">
                            Masak Enak Anak Kos,{" "}
                            <span className="bb-stamp mt-1 text-3xl sm:text-5xl">
                                Tanpa Ribet
                            </span>
                        </h1>
                        <p className="mx-auto mt-4 max-w-xl text-base font-medium text-foreground/90 sm:text-lg">
                            Resep jujur dengan bahan warung terdekat, alat seadanya, dan
                            langsung ke langkah memasak. Nol iklan, nol basa-basi.
                        </p>

                        <form
                            onSubmit={handleSearch}
                            className="mx-auto mt-7 flex max-w-xl flex-col gap-2 sm:flex-row"
                        >
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Cari resep, misal: telur, kangkung, rice cooker..."
                                    aria-label="Cari resep"
                                    className="h-12 rounded-xl border border-[#DCD6CA] bg-white pl-10 text-base shadow-sm focus-visible:border-amber-400 focus-visible:ring-2 focus-visible:ring-amber-400/50"
                                />
                            </div>
                            <Button
                                type="submit"
                                className="h-12 rounded-xl bg-foreground px-6 font-display text-sm font-black uppercase tracking-wide text-white shadow-sm hover:bg-foreground/90"
                            >
                                Cari Resep
                            </Button>
                        </form>
                    </div>
                </div>
            </section>

            {/* Horizontal Category Pills */}
            <section className="border-b border-[#E7E2D8] bg-white/80 backdrop-blur-sm">
                <div className="container mx-auto px-4 py-4">
                    <div className="scrollbar-none flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center">
                        <span className="shrink-0 font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                            Kategori:
                        </span>
                        <Link
                            href="/recipes"
                            className="shrink-0 rounded-full border border-foreground/20 bg-primary px-4 py-1.5 font-display text-xs font-extrabold uppercase tracking-wide text-foreground shadow-xs transition-transform hover:-translate-y-0.5"
                        >
                            Semua Resep
                        </Link>
                        {categories.map((cat) => (
                            <Link
                                key={cat.id}
                                href={`/recipes?category=${encodeURIComponent(cat.id)}`}
                                className="shrink-0 rounded-full border border-[#E7E2D8] bg-white px-4 py-1.5 font-display text-xs font-extrabold uppercase tracking-wide text-foreground transition-colors hover:border-amber-300 hover:bg-amber-50"
                            >
                                {cat.name}
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Warm Stats Band */}
            <section className="border-b border-[#E7E2D8] bg-[#F7F5F0]">
                <div className="container mx-auto grid grid-cols-1 divide-y divide-border px-4 py-5 text-center sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    <div className="py-2 sm:py-0">
                        <p className="font-display text-2xl font-black text-foreground">
                            {totalRecipes || 8}+ Menu
                        </p>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Resep Teruji Anak Kos
                        </p>
                    </div>
                    <div className="py-2 sm:py-0">
                        <p className="inline-flex items-center justify-center gap-1.5 font-display text-2xl font-black text-foreground">
                            <Clock className="h-5 w-5 text-foreground" />
                            &le; 15 Menit
                        </p>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Mayoritas Menu Cepat
                        </p>
                    </div>
                    <div className="py-2 sm:py-0">
                        <p className="inline-flex items-center justify-center gap-1.5 font-display text-2xl font-black text-foreground">
                            <Sparkles className="h-5 w-5 text-foreground" />
                            100% Bersih
                        </p>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Tanpa Iklan &amp; Popup
                        </p>
                    </div>
                </div>
            </section>

            {/* Featured Recipes Grid */}
            <section className="container mx-auto px-4 py-12">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="bb-eyebrow">Pilihan Editor</p>
                        <h2 className="bb-heading mt-1 text-2xl sm:text-3xl">
                            <span className="bb-underline">Resep Terbaru</span>
                        </h2>
                    </div>
                    <Button
                        asChild
                        variant="outline"
                        className="border-2 border-foreground font-display text-xs font-extrabold uppercase tracking-wide"
                    >
                        <Link href="/recipes">
                            Lihat Semua Resep
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </Button>
                </div>

                {loading ? (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {recipes.map((recipe) => (
                            <RecipeCard key={recipe.id} recipe={recipe} />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
