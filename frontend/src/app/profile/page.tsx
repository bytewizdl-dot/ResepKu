"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Edit, Plus, Trash2, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { RecipeCard } from "@/components/RecipeCard";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { deleteRecipe, getFavorites, getMyRecipes, toggleFavorite } from "@/lib/api";
import type { Recipe } from "@/types";

export default function ProfilePage() {
    const { user, role, loading: authLoading } = useAuth();
    const [myRecipes, setMyRecipes] = useState<Recipe[]>([]);
    const [favorites, setFavorites] = useState<Recipe[]>([]);
    const [loading, setLoading] = useState(true);

    const loadProfileData = useCallback(async () => {
        if (!user) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const [mine, favs] = await Promise.all([
                getMyRecipes(user.id),
                getFavorites(),
            ]);
            setMyRecipes(mine);
            setFavorites(favs);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (!authLoading) {
            void loadProfileData();
        }
    }, [authLoading, loadProfileData]);

    const handleDeleteRecipe = async (id: string) => {
        await deleteRecipe(id);
        setMyRecipes((prev) => prev.filter((r) => r.id !== id));
        toast.success("Resep berhasil dihapus.");
    };

    const handleRemoveFavorite = async (id: string) => {
        await toggleFavorite(id);
        setFavorites((prev) => prev.filter((r) => r.id !== id));
        toast.success("Dihapus dari favorit.");
    };

    if (authLoading) {
        return (
            <div className="container mx-auto px-4 py-10">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="mt-6 h-64 w-full" />
            </div>
        );
    }

    if (role === "visitor" || !user) {
        return (
            <div className="container mx-auto max-w-xl px-4 py-16 text-center">
                <h1 className="bb-heading text-3xl">Profil Saya</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Masuk untuk melihat resep buatanmu dan daftar favorit yang tersimpan.
                </p>
                <Button
                    asChild
                    className="mt-6 rounded-xl border border-[#DCD6CA] bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                >
                    <Link href="/login?redirect=/profile">Masuk Sekarang</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-10">
            {/* User Info Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCD6CA] bg-primary/20 p-6">
                <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#DCD6CA] bg-primary text-foreground">
                        <UserIcon className="h-7 w-7" />
                    </div>
                    <div>
                        <span className="border border-foreground bg-white px-2 py-0.5 font-display text-[10px] font-extrabold uppercase">
                            {user.role}
                        </span>
                        <h1 className="bb-heading mt-1 text-2xl sm:text-3xl">
                            {user.name}
                        </h1>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                </div>

                <Button
                    asChild
                    className="rounded-xl border border-[#DCD6CA] bg-primary font-display text-xs font-extrabold uppercase text-foreground shadow-[2px_2px_0_0_hsl(var(--ink))]"
                >
                    <Link href="/recipes/new">
                        <Plus className="h-4 w-4" />
                        Tulis Resep Baru
                    </Link>
                </Button>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="resep-saya" className="mt-8">
                <TabsList className="h-auto rounded-xl rounded-xl border border-[#DCD6CA] bg-muted p-1">
                    <TabsTrigger
                        value="resep-saya"
                        className="rounded-xl font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Resep Saya ({myRecipes.length})
                    </TabsTrigger>
                    <TabsTrigger
                        value="favorit-saya"
                        className="rounded-xl font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Favorit Saya ({favorites.length})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="resep-saya" className="mt-6">
                    {loading ? (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {[1, 2, 3].map((i) => (
                                <Skeleton key={i} className="aspect-[4/3] w-full" />
                            ))}
                        </div>
                    ) : myRecipes.length === 0 ? (
                        <div className="rounded-xl border border-[#DCD6CA] bg-muted/40 p-8 text-center">
                            <p className="font-display text-lg font-black uppercase">
                                Belum Ada Resep
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Bagikan resep andalan kosanmu sekarang!
                            </p>
                            <Button
                                asChild
                                className="mt-4 rounded-xl border border-[#DCD6CA] bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                            >
                                <Link href="/recipes/new">Buat Resep Pertama</Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {myRecipes.map((recipe) => (
                                <div key={recipe.id} className="flex flex-col">
                                    <RecipeCard recipe={recipe} />
                                    <div className="mt-2 flex gap-2">
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                            className="flex-1 rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                        >
                                            <Link href={`/recipes/${recipe.id}/edit`}>
                                                <Edit className="h-3.5 w-3.5" />
                                                Edit
                                            </Link>
                                        </Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button
                                                    variant="destructive"
                                                    size="sm"
                                                    className="flex-1 rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Hapus
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50 sm:rounded-xl">
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle className="font-display font-black uppercase">
                                                        Hapus Resep?
                                                    </AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Resep &ldquo;{recipe.title}&rdquo; akan
                                                        dihapus secara permanen.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase">
                                                        Batal
                                                    </AlertDialogCancel>
                                                    <AlertDialogAction
                                                        onClick={() =>
                                                            void handleDeleteRecipe(recipe.id)
                                                        }
                                                        className="rounded-xl border border-[#DCD6CA] bg-destructive font-display text-xs font-extrabold uppercase text-white"
                                                    >
                                                        Ya, Hapus
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="favorit-saya" className="mt-6">
                    {loading ? (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {[1, 2, 3].map((i) => (
                                <Skeleton key={i} className="aspect-[4/3] w-full" />
                            ))}
                        </div>
                    ) : favorites.length === 0 ? (
                        <div className="rounded-xl border border-[#DCD6CA] bg-muted/40 p-8 text-center">
                            <p className="font-display text-lg font-black uppercase">
                                Belum Ada Favorit
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Simpan resep yang ingin kamu masak nanti dari halaman detail resep.
                            </p>
                            <Button
                                asChild
                                variant="outline"
                                className="mt-4 rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                            >
                                <Link href="/recipes">Jelajah Resep</Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {favorites.map((recipe) => (
                                <div key={recipe.id} className="flex flex-col">
                                    <RecipeCard recipe={recipe} />
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => void handleRemoveFavorite(recipe.id)}
                                        className="mt-2 rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                    >
                                        Hapus dari Favorit
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
