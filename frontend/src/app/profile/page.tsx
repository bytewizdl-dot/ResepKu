"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Edit, KeyRound, Mail, Plus, Search, Trash2, User as UserIcon, Users } from "lucide-react";
import { toast } from "sonner";
import { AdminEditCredentialsDialog } from "@/components/AdminEditCredentialsDialog";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import {
    ApiError,
    changeMyEmail,
    changeMyPassword,
    deleteRecipe,
    getFavorites,
    getMyRecipes,
    getUsers,
    toggleFavorite,
} from "@/lib/api";
import { changeEmailSchema, changePasswordSchema, zodFieldErrors } from "@/lib/validation";
import type { Recipe, User } from "@/types";

export default function ProfilePage() {
    const { user, role, loading: authLoading, updateCurrentUser } = useAuth();
    const [myRecipes, setMyRecipes] = useState<Recipe[]>([]);
    const [favorites, setFavorites] = useState<Recipe[]>([]);
    const [loading, setLoading] = useState(true);

    // Account management: email
    const [newEmail, setNewEmail] = useState("");
    const [emailCurrentPassword, setEmailCurrentPassword] = useState("");
    const [emailErrors, setEmailErrors] = useState<Record<string, string>>({});
    const [savingEmail, setSavingEmail] = useState(false);

    // Account management: password
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
    const [savingPassword, setSavingPassword] = useState(false);

    // Admin member credential management
    const [managedUsers, setManagedUsers] = useState<User[]>([]);
    const [memberQuery, setMemberQuery] = useState("");
    const [editingMember, setEditingMember] = useState<User | null>(null);

    const loadProfileData = useCallback(async () => {
        if (!user) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const [mine, favs, allUsers] = await Promise.all([
                getMyRecipes(user.id),
                getFavorites(),
                role === "admin" ? getUsers() : Promise.resolve([]),
            ]);
            setMyRecipes(mine);
            setFavorites(favs);
            setManagedUsers(allUsers);
        } finally {
            setLoading(false);
        }
    }, [user, role]);

    useEffect(() => {
        if (user) {
            setNewEmail(user.email);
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

    const handleChangeEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = changeEmailSchema.safeParse({
            email: newEmail,
            current_password: emailCurrentPassword,
        });
        if (!parsed.success) {
            setEmailErrors(zodFieldErrors(parsed.error));
            return;
        }
        setEmailErrors({});
        setSavingEmail(true);
        try {
            const updated = await changeMyEmail(parsed.data);
            updateCurrentUser(updated);
            setEmailCurrentPassword("");
            toast.success("Email berhasil diperbarui.");
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : "Gagal memperbarui email.");
        } finally {
            setSavingEmail(false);
        }
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = changePasswordSchema.safeParse({
            current_password: currentPassword,
            new_password: newPassword,
            confirm_password: confirmPassword,
        });
        if (!parsed.success) {
            setPasswordErrors(zodFieldErrors(parsed.error));
            return;
        }
        setPasswordErrors({});
        setSavingPassword(true);
        try {
            await changeMyPassword({
                current_password: parsed.data.current_password,
                new_password: parsed.data.new_password,
            });
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            toast.success("Password berhasil diperbarui.");
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : "Gagal memperbarui password.");
        } finally {
            setSavingPassword(false);
        }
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
                    <TabsTrigger
                        value="manajemen-akun"
                        className="rounded-xl font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Manajemen Akun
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
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <span
                                            className={`rounded-md px-2 py-0.5 font-display text-[10px] font-extrabold uppercase ${
                                                recipe.visibility_status === "published"
                                                    ? "bg-emerald-100 text-emerald-800"
                                                    : recipe.visibility_status === "pending"
                                                      ? "bg-amber-100 text-amber-900"
                                                      : "bg-destructive/15 text-destructive"
                                            }`}
                                        >
                                            {recipe.visibility_status === "published"
                                                ? "Dipublikasikan"
                                                : recipe.visibility_status === "pending"
                                                  ? "Menunggu Verifikasi"
                                                  : recipe.visibility_status === "rejected"
                                                    ? "Ditolak"
                                                    : "Disembunyikan"}
                                        </span>
                                    </div>
                                    <RecipeCard recipe={recipe} />
                                    {recipe.visibility_status === "rejected" && recipe.moderation_note && (
                                        <p className="mt-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                                            Alasan ditolak: {recipe.moderation_note}
                                        </p>
                                    )}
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
                                    {recipe.favorited_at && (
                                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                            <Calendar className="h-3.5 w-3.5 text-amber-600" />
                                            Disimpan ke favorit{" "}
                                            {new Date(recipe.favorited_at).toLocaleDateString("id-ID", {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric",
                                            })}
                                        </p>
                                    )}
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

                <TabsContent value="manajemen-akun" className="mt-6 space-y-8">
                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* Ubah Email */}
                        <form
                            onSubmit={(e) => void handleChangeEmail(e)}
                            noValidate
                            className="space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm"
                        >
                            <div className="flex items-center gap-2">
                                <Mail className="h-5 w-5 text-amber-600" />
                                <h2 className="font-display text-lg font-black uppercase">
                                    Ubah Email
                                </h2>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Email aktif saat ini:{" "}
                                <span className="font-semibold text-foreground">{user.email}</span>
                            </p>
                            <div className="space-y-1.5">
                                <Label htmlFor="account-new-email" className="font-bold">
                                    Email Baru
                                </Label>
                                <Input
                                    id="account-new-email"
                                    type="email"
                                    value={newEmail}
                                    onChange={(e) => setNewEmail(e.target.value)}
                                    placeholder="nama@email.com"
                                    className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                                />
                                {emailErrors.email && (
                                    <p className="text-xs font-semibold text-destructive">
                                        {emailErrors.email}
                                    </p>
                                )}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="account-email-password" className="font-bold">
                                    Password Saat Ini
                                </Label>
                                <Input
                                    id="account-email-password"
                                    type="password"
                                    value={emailCurrentPassword}
                                    onChange={(e) => setEmailCurrentPassword(e.target.value)}
                                    placeholder="Masukkan password saat ini"
                                    className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                                />
                                {emailErrors.current_password && (
                                    <p className="text-xs font-semibold text-destructive">
                                        {emailErrors.current_password}
                                    </p>
                                )}
                            </div>
                            <Button
                                type="submit"
                                disabled={savingEmail}
                                className="rounded-xl border border-[#DCD6CA] bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                            >
                                {savingEmail ? "Menyimpan..." : "Simpan Email"}
                            </Button>
                        </form>

                        {/* Ubah Password */}
                        <form
                            onSubmit={(e) => void handleChangePassword(e)}
                            noValidate
                            className="space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm"
                        >
                            <div className="flex items-center gap-2">
                                <KeyRound className="h-5 w-5 text-amber-600" />
                                <h2 className="font-display text-lg font-black uppercase">
                                    Ubah Password
                                </h2>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="account-current-password" className="font-bold">
                                    Password Saat Ini
                                </Label>
                                <Input
                                    id="account-current-password"
                                    type="password"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    placeholder="Masukkan password saat ini"
                                    className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                                />
                                {passwordErrors.current_password && (
                                    <p className="text-xs font-semibold text-destructive">
                                        {passwordErrors.current_password}
                                    </p>
                                )}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="account-new-password" className="font-bold">
                                    Password Baru
                                </Label>
                                <Input
                                    id="account-new-password"
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Minimal 6 karakter"
                                    className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                                />
                                {passwordErrors.new_password && (
                                    <p className="text-xs font-semibold text-destructive">
                                        {passwordErrors.new_password}
                                    </p>
                                )}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="account-confirm-password" className="font-bold">
                                    Konfirmasi Password Baru
                                </Label>
                                <Input
                                    id="account-confirm-password"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Ulangi password baru"
                                    className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                                />
                                {passwordErrors.confirm_password && (
                                    <p className="text-xs font-semibold text-destructive">
                                        {passwordErrors.confirm_password}
                                    </p>
                                )}
                            </div>
                            <Button
                                type="submit"
                                disabled={savingPassword}
                                className="rounded-xl border border-[#DCD6CA] bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                            >
                                {savingPassword ? "Menyimpan..." : "Simpan Password"}
                            </Button>
                        </form>
                    </div>

                    {/* Admin: Kelola Email & Password Member */}
                    {role === "admin" && (
                        <div className="space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <Users className="h-5 w-5 text-amber-600" />
                                    <div>
                                        <h2 className="font-display text-lg font-black uppercase">
                                            Kelola Email &amp; Password Member
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            Khusus Admin: perbarui email atau atur ulang password akun member.
                                        </p>
                                    </div>
                                </div>
                                <div className="relative w-full max-w-xs">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={memberQuery}
                                        onChange={(e) => setMemberQuery(e.target.value)}
                                        placeholder="Cari nama atau email member..."
                                        className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] pl-9 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                                    />
                                </div>
                            </div>

                            <div className="space-y-3">
                                {managedUsers
                                    .filter((u) => {
                                        if (u.id === user.id) return false;
                                        const q = memberQuery.trim().toLowerCase();
                                        if (!q) return true;
                                        return (
                                            u.name.toLowerCase().includes(q) ||
                                            u.email.toLowerCase().includes(q)
                                        );
                                    })
                                    .map((member) => (
                                        <div
                                            key={member.id}
                                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] p-4"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p className="font-display text-sm font-black uppercase">
                                                        {member.name}
                                                    </p>
                                                    <span className="border border-foreground bg-white px-2 py-0.5 font-display text-[10px] font-extrabold uppercase">
                                                        {member.role}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    {member.email}
                                                </p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setEditingMember(member)}
                                                className="rounded-xl border border-[#DCD6CA] bg-white font-display text-xs font-extrabold uppercase"
                                            >
                                                <KeyRound className="h-3.5 w-3.5" />
                                                Ubah Email / Password
                                            </Button>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}

                    <AdminEditCredentialsDialog
                        targetUser={editingMember}
                        open={Boolean(editingMember)}
                        onOpenChange={(open) => {
                            if (!open) setEditingMember(null);
                        }}
                        onUpdated={(updated) => {
                            setManagedUsers((prev) =>
                                prev.map((u) => (u.id === updated.id ? updated : u))
                            );
                        }}
                    />
                </TabsContent>
            </Tabs>
        </div>
    );
}
