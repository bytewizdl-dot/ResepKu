"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RecipeForm } from "@/components/RecipeForm";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getRecipeById } from "@/lib/api";
import type { Recipe } from "@/types";

export default function EditRecipePage() {
    const params = useParams<{ id: string }>();
    const { role, user, loading: authLoading } = useAuth();
    const [recipe, setRecipe] = useState<Recipe | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        async function load() {
            setLoading(true);
            try {
                const rec = await getRecipeById(params.id);
                if (active) setRecipe(rec);
            } finally {
                if (active) setLoading(false);
            }
        }
        void load();
        return () => {
            active = false;
        };
    }, [params.id]);

    if (loading || authLoading) {
        return (
            <div className="container mx-auto max-w-3xl px-4 py-10">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="mt-6 h-96 w-full" />
            </div>
        );
    }

    if (role === "visitor") {
        return (
            <div className="container mx-auto max-w-xl px-4 py-16 text-center">
                <h1 className="bb-heading text-3xl">Akses Terbatas</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Silakan masuk terlebih dahulu untuk mengedit resep.
                </p>
                <Button
                    asChild
                    className="mt-6 border-2 border-foreground bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                >
                    <Link href={`/login?redirect=/recipes/${params.id}/edit`}>
                        Masuk
                    </Link>
                </Button>
            </div>
        );
    }

    if (!recipe) {
        return (
            <div className="container mx-auto max-w-xl px-4 py-16 text-center">
                <h1 className="bb-heading text-3xl">Resep Tidak Ditemukan</h1>
                <Button
                    asChild
                    className="mt-6 border-2 border-foreground bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                >
                    <Link href="/recipes">Kembali ke Resep</Link>
                </Button>
            </div>
        );
    }

    const canEdit = role === "admin" || user?.id === recipe.author_id;
    if (!canEdit) {
        return (
            <div className="container mx-auto max-w-xl px-4 py-16 text-center">
                <h1 className="bb-heading text-3xl">Tidak Diizinkan</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Kamu hanya bisa mengedit resep buatanmu sendiri.
                </p>
                <Button
                    asChild
                    variant="outline"
                    className="mt-6 border-2 border-foreground font-display text-xs font-extrabold uppercase"
                >
                    <Link href={`/recipes/${recipe.id}`}>Kembali ke Detail Resep</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-3xl px-4 py-10">
            <div className="mb-8 border-b-2 border-foreground pb-5">
                <p className="bb-eyebrow">Perbarui Resep</p>
                <h1 className="bb-heading mt-1 text-3xl sm:text-4xl">
                    <span className="bb-underline">Edit Resep</span>
                </h1>
            </div>
            <RecipeForm initialRecipe={recipe} />
        </div>
    );
}
