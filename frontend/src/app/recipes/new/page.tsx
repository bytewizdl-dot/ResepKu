"use client";

import Link from "next/link";
import { RecipeForm } from "@/components/RecipeForm";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export default function NewRecipePage() {
    const { role, loading } = useAuth();

    if (!loading && role === "visitor") {
        return (
            <div className="container mx-auto max-w-xl px-4 py-16 text-center">
                <h1 className="bb-heading text-3xl">Masuk Terlebih Dahulu</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Kamu harus masuk sebagai Member untuk menulis dan membagikan resep baru.
                </p>
                <Button
                    asChild
                    className="mt-6 border-2 border-foreground bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                >
                    <Link href="/login?redirect=/recipes/new">Masuk Sekarang</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-3xl px-4 py-10">
            <div className="mb-8 border-b-2 border-foreground pb-5">
                <p className="bb-eyebrow">Kontribusi Komunitas</p>
                <h1 className="bb-heading mt-1 text-3xl sm:text-4xl">
                    <span className="bb-underline">Tulis Resep Baru</span>
                </h1>
            </div>
            <RecipeForm />
        </div>
    );
}
