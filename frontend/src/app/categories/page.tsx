"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FolderOpen } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategories, getRecipes } from "@/lib/api";
import type { Category, Recipe } from "@/types";

export default function CategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        async function load() {
            setLoading(true);
            try {
                const [cats, recs] = await Promise.all([
                    getCategories(),
                    getRecipes({ page: 1, limit: 100 }),
                ]);
                if (!active) return;
                setCategories(cats);
                setRecipes(recs.data);
            } finally {
                if (active) setLoading(false);
            }
        }
        void load();
        return () => {
            active = false;
        };
    }, []);

    return (
        <div className="container mx-auto px-4 py-10">
            <div className="border-b-2 border-foreground pb-6">
                <p className="bb-eyebrow">Eksplorasi Berdasarkan Tema</p>
                <h1 className="bb-heading mt-1 text-3xl sm:text-4xl">
                    <span className="bb-underline">Kategori Masakan</span>
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
                    Pilih kategori sesuai alat masak dan bahan yang ada di kosanmu hari ini.
                </p>
            </div>

            {loading ? (
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <Skeleton key={i} className="h-44 w-full" />
                    ))}
                </div>
            ) : (
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((cat) => {
                        const count = recipes.filter((r) => r.category_id === cat.id).length;
                        return (
                            <Link
                                key={cat.id}
                                href={`/recipes?category=${encodeURIComponent(cat.id)}`}
                                className="group flex flex-col justify-between border-2 border-foreground bg-white p-6 transition-transform hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_hsl(var(--ink))]"
                            >
                                <div>
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex h-10 w-10 items-center justify-center border-2 border-foreground bg-primary text-foreground">
                                            <FolderOpen className="h-5 w-5" />
                                        </span>
                                        <span className="border border-foreground bg-muted px-2.5 py-0.5 font-display text-xs font-extrabold uppercase">
                                            {count} Resep
                                        </span>
                                    </div>
                                    <h2 className="mt-4 font-display text-xl font-black uppercase text-foreground group-hover:underline decoration-primary decoration-[3px] underline-offset-4">
                                        {cat.name}
                                    </h2>
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        {cat.description}
                                    </p>
                                </div>

                                <div className="mt-6 inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wide text-foreground">
                                    Lihat Resep
                                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
