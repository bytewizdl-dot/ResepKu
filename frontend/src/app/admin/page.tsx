"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
    Ban,
    Check,
    CheckCircle2,
    Edit,
    ExternalLink,
    EyeOff,
    FolderPlus,
    KeyRound,
    Search,
    ShieldAlert,
    ShieldCheck,
    Trash2,
    Users,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { AdminEditCredentialsDialog } from "@/components/AdminEditCredentialsDialog";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import {
    ApiError,
    createCategory,
    deleteCategory,
    deleteRecipe,
    getAdminRecipes,
    getCategories,
    getPendingRecipes,
    getReports,
    getUsers,
    moderateRecipe,
    resolveReport,
    setUserBlocked,
    updateCategory,
    updateUserRole,
} from "@/lib/api";
import { categorySchema, zodFieldErrors } from "@/lib/validation";
import type { Category, Recipe, Report, ReportAction, Role, User } from "@/types";

const ADMIN_TABS = new Set(["moderasi-resep", "laporan", "resep", "kategori", "pengguna"]);

function normalizeRecipeText(value: string): string {
    return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function getPendingRecipeKey(rec: Recipe): string {
    return [
        rec.author_id,
        rec.category_id,
        normalizeRecipeText(rec.title),
        normalizeRecipeText(rec.description),
        rec.servings,
        rec.cook_time_minutes,
    ].join("|");
}

function deduplicatePendingRecipes(items: Recipe[]): Recipe[] {
    const seenIds = new Set<string>();
    const seenKeys = new Set<string>();
    return items.filter((item) => {
        if (seenIds.has(item.id)) return false;
        const key = getPendingRecipeKey(item);
        if (seenKeys.has(key)) return false;
        seenIds.add(item.id);
        seenKeys.add(key);
        return true;
    });
}

function AdminTabSync({
    onTabChange,
}: {
    onTabChange: (tab: string) => void;
}) {
    const searchParams = useSearchParams();
    const tabParam = searchParams.get("tab");

    useEffect(() => {
        if (tabParam && ADMIN_TABS.has(tabParam)) {
            onTabChange(tabParam);
        }
    }, [tabParam, onTabChange]);

    return null;
}

export default function AdminPage() {
    const { user: currentUser, role, loading: authLoading, isOfflineDemo, switchDemoRole } = useAuth();
    const [activeTab, setActiveTab] = useState("moderasi-resep");

    const [reports, setReports] = useState<Report[]>([]);
    const [pendingRecipes, setPendingRecipes] = useState<Recipe[]>([]);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [recipeQuery, setRecipeQuery] = useState("");
    const [categories, setCategories] = useState<Category[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);

    // Category form state
    const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
    const [catName, setCatName] = useState("");
    const [catDesc, setCatDesc] = useState("");
    const [catErrors, setCatErrors] = useState<Record<string, string>>({});
    const [savingCategory, setSavingCategory] = useState(false);

    // User credentials dialog state
    const [editingCredsUser, setEditingCredsUser] = useState<User | null>(null);

    // Recipe moderation reject dialog state
    const [rejectTarget, setRejectTarget] = useState<Recipe | null>(null);
    const [rejectNote, setRejectNote] = useState("");
    const [moderatingId, setModeratingId] = useState<string | null>(null);
    const loadSeqRef = useRef(0);

    const loadAdminData = useCallback(async () => {
        if (role !== "admin") {
            setLoading(false);
            return;
        }
        const seq = ++loadSeqRef.current;
        setLoading(true);
        try {
            const [reps, pending, recs, cats, usrs] = await Promise.all([
                getReports(),
                getPendingRecipes(),
                getAdminRecipes({ limit: 50 }),
                getCategories(),
                getUsers(),
            ]);
            if (seq !== loadSeqRef.current) return;
            setReports(reps);
            setPendingRecipes(deduplicatePendingRecipes(pending));
            setRecipes(recs.items);
            setCategories(cats);
            setUsers(usrs);
        } finally {
            if (seq === loadSeqRef.current) {
                setLoading(false);
            }
        }
    }, [role]);

    useEffect(() => {
        if (!authLoading) {
            void loadAdminData();
        }
    }, [authLoading, loadAdminData]);

    const handleResolveReport = async (reportId: string, action: ReportAction) => {
        const updated = await resolveReport(reportId, action);
        setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
        toast.success(
            action === "hide"
                ? "Target disembunyikan dan laporan diselesaikan."
                : "Laporan diabaikan."
        );
    };

    const handleSaveCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = categorySchema.safeParse({ name: catName, description: catDesc });
        if (!parsed.success) {
            setCatErrors(zodFieldErrors(parsed.error));
            return;
        }
        setCatErrors({});
        setSavingCategory(true);
        try {
            if (editingCategoryId) {
                const updated = await updateCategory(editingCategoryId, parsed.data);
                setCategories((prev) =>
                    prev.map((c) => (c.id === editingCategoryId ? updated : c))
                );
                toast.success("Kategori diperbarui.");
            } else {
                const created = await createCategory(parsed.data);
                setCategories((prev) => [...prev, created]);
                toast.success("Kategori baru ditambahkan.");
            }
            setEditingCategoryId(null);
            setCatName("");
            setCatDesc("");
        } catch (err) {
            toast.error(
                err instanceof ApiError ? err.message : "Gagal menyimpan kategori."
            );
        } finally {
            setSavingCategory(false);
        }
    };

    const handleStartEditCategory = (cat: Category) => {
        setEditingCategoryId(cat.id);
        setCatName(cat.name);
        setCatDesc(cat.description);
    };

    const handleDeleteCategory = async (id: string) => {
        await deleteCategory(id);
        setCategories((prev) => prev.filter((c) => c.id !== id));
        toast.success("Kategori dihapus.");
    };

    const handleChangeUserRole = async (userId: string, nextRole: Role) => {
        const updated = await updateUserRole(userId, nextRole);
        setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
        toast.success(`Peran ${updated.name} diubah menjadi ${nextRole}.`);
    };

    const handleToggleUserBlocked = async (usr: User) => {
        const nextBlocked = !usr.is_blocked;
        try {
            const updated = await setUserBlocked(usr.id, nextBlocked);
            setUsers((prev) => prev.map((u) => (u.id === usr.id ? updated : u)));
            toast.success(
                nextBlocked
                    ? `Akun ${updated.name} diblokir.`
                    : `Blokir akun ${updated.name} dibuka.`
            );
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : "Gagal memperbarui status blokir.");
        }
    };

    const handleDeleteRecipe = async (rec: Recipe) => {
        if (!window.confirm(`Hapus resep "${rec.title}" secara permanen?`)) {
            return;
        }
        try {
            await deleteRecipe(rec.id);
            setRecipes((prev) => prev.filter((r) => r.id !== rec.id));
            setPendingRecipes((prev) => prev.filter((r) => r.id !== rec.id));
            toast.success(`Resep "${rec.title}" dihapus.`);
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : "Gagal menghapus resep.");
        }
    };

    const handleApproveRecipe = async (rec: Recipe) => {
        if (moderatingId) return;
        setModeratingId(rec.id);
        try {
            const updated = await moderateRecipe(rec.id, "approve");
            const recKey = getPendingRecipeKey(rec);
            setPendingRecipes((prev) =>
                prev.filter((r) => r.id !== rec.id && getPendingRecipeKey(r) !== recKey)
            );
            setRecipes((prev) => {
                const filtered = prev.filter(
                    (r) =>
                        r.id === rec.id ||
                        !(r.visibility_status === "pending" && getPendingRecipeKey(r) === recKey)
                );
                return filtered.some((r) => r.id === rec.id)
                    ? filtered.map((r) => (r.id === rec.id ? updated : r))
                    : [updated, ...filtered];
            });
            toast.success(`Resep "${rec.title}" disetujui dan dipublikasikan.`);
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : "Gagal menyetujui resep.");
        } finally {
            setModeratingId(null);
        }
    };

    const handleRejectRecipe = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!rejectTarget || moderatingId) return;
        const target = rejectTarget;
        setModeratingId(target.id);
        try {
            const updated = await moderateRecipe(target.id, "reject", rejectNote);
            const targetKey = getPendingRecipeKey(target);
            setPendingRecipes((prev) =>
                prev.filter((r) => r.id !== target.id && getPendingRecipeKey(r) !== targetKey)
            );
            setRecipes((prev) => {
                const filtered = prev.filter(
                    (r) =>
                        r.id === target.id ||
                        !(r.visibility_status === "pending" && getPendingRecipeKey(r) === targetKey)
                );
                return filtered.some((r) => r.id === target.id)
                    ? filtered.map((r) => (r.id === target.id ? updated : r))
                    : [updated, ...filtered];
            });
            toast.success(`Resep "${target.title}" ditolak dan notifikasi dikirim ke penulis.`);
            setRejectTarget(null);
            setRejectNote("");
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : "Gagal menolak resep.");
        } finally {
            setModeratingId(null);
        }
    };

    if (authLoading) {
        return (
            <div className="container mx-auto px-4 py-10">
                <Skeleton className="h-12 w-64" />
                <Skeleton className="mt-6 h-80 w-full" />
            </div>
        );
    }

    if (role !== "admin") {
        return (
            <div className="container mx-auto max-w-xl px-4 py-16 text-center">
                <ShieldAlert className="mx-auto h-12 w-12 text-destructive" />
                <h1 className="bb-heading mt-3 text-3xl">Khusus Admin</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Halaman ini hanya dapat diakses oleh akun dengan peran Admin.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button
                        asChild
                        variant="outline"
                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                    >
                        <Link href="/login?redirect=/admin">Masuk sebagai Admin</Link>
                    </Button>
                    {isOfflineDemo && (
                        <Button
                            type="button"
                            onClick={() => void switchDemoRole("admin")}
                            className="rounded-xl border border-[#DCD6CA] bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                        >
                            Aktifkan Demo Admin
                        </Button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-10">
            <Suspense fallback={null}>
                <AdminTabSync onTabChange={setActiveTab} />
            </Suspense>
            <div className="border-b-2 border-foreground pb-6">
                <div className="inline-flex items-center gap-2 border border-foreground bg-primary px-2.5 py-0.5 font-display text-xs font-extrabold uppercase">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Moderasi &amp; Sistem
                </div>
                <h1 className="bb-heading mt-2 text-3xl sm:text-4xl">
                    <span className="bb-underline">Panel Admin</span>
                </h1>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-8">
                <TabsList className="h-auto flex-wrap rounded-xl border border-[#E7E2D8] bg-[#F7F5F0] p-1">
                    <TabsTrigger
                        value="moderasi-resep"
                        className="rounded-xl font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Moderasi Resep ({pendingRecipes.length})
                    </TabsTrigger>
                    <TabsTrigger
                        value="laporan"
                        className="rounded-xl font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Laporan Masuk ({reports.filter((r) => r.status === "pending").length})
                    </TabsTrigger>
                    <TabsTrigger
                        value="resep"
                        className="rounded-xl font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Kelola Resep ({recipes.length})
                    </TabsTrigger>
                    <TabsTrigger
                        value="kategori"
                        className="rounded-xl font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Kelola Kategori ({categories.length})
                    </TabsTrigger>
                    <TabsTrigger
                        value="pengguna"
                        className="rounded-xl font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Kelola Pengguna ({users.length})
                    </TabsTrigger>
                </TabsList>

                {/* Tab 0: Moderasi Resep */}
                <TabsContent value="moderasi-resep" className="mt-6 space-y-4">
                    {loading ? (
                        <Skeleton className="h-48 w-full" />
                    ) : pendingRecipes.length === 0 ? (
                        <div className="rounded-xl border border-[#DCD6CA] bg-muted/30 p-8 text-center">
                            <p className="font-display text-lg font-black uppercase">
                                Tidak Ada Resep Menunggu Verifikasi
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Semua resep yang diajukan member sudah diverifikasi.
                            </p>
                        </div>
                    ) : (
                        pendingRecipes.map((rec) => (
                            <div
                                key={rec.id}
                                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E7E2D8] bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                            >
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="bg-amber-100 px-2 py-0.5 font-display text-[11px] font-extrabold uppercase text-amber-900">
                                            Menunggu Verifikasi
                                        </span>
                                        <span className="border border-foreground bg-muted px-2 py-0.5 font-display text-[11px] font-extrabold uppercase">
                                            {rec.category_name}
                                        </span>
                                    </div>
                                    <h3 className="font-display text-lg font-black uppercase">
                                        {rec.title}
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        Oleh {rec.author_name} · {rec.cook_time_minutes} menit · {rec.servings} porsi · {rec.ingredients.length} bahan · {rec.steps.length} langkah
                                    </p>
                                    <p className="line-clamp-2 text-sm text-foreground/80">
                                        {rec.description}
                                    </p>
                                </div>

                                <div className="flex shrink-0 flex-wrap gap-2">
                                    <Button
                                        asChild
                                        variant="outline"
                                        size="sm"
                                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                    >
                                        <Link href={`/recipes/${rec.id}`}>
                                            <ExternalLink className="h-4 w-4" />
                                            Lihat Detail
                                        </Link>
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={Boolean(moderatingId)}
                                        onClick={() => void handleApproveRecipe(rec)}
                                        className="rounded-xl border border-[#DCD6CA] bg-emerald-600 font-display text-xs font-extrabold uppercase text-white hover:bg-emerald-700"
                                    >
                                        <Check className="h-4 w-4" />
                                        Setujui
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        disabled={Boolean(moderatingId)}
                                        onClick={() => {
                                            setRejectTarget(rec);
                                            setRejectNote("");
                                        }}
                                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                    >
                                        <X className="h-4 w-4" />
                                        Tolak
                                    </Button>
                                </div>
                            </div>
                        ))
                    )}
                </TabsContent>

                {/* Tab 1: Laporan Masuk */}
                <TabsContent value="laporan" className="mt-6 space-y-4">
                    {loading ? (
                        <Skeleton className="h-48 w-full" />
                    ) : reports.length === 0 ? (
                        <div className="rounded-xl border border-[#DCD6CA] bg-muted/30 p-8 text-center">
                            <p className="font-display text-lg font-black uppercase">
                                Tidak Ada Laporan
                            </p>
                        </div>
                    ) : (
                        reports.map((rep) => (
                            <div
                                key={rep.id}
                                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E7E2D8] bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                            >
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="border border-foreground bg-muted px-2 py-0.5 font-display text-[11px] font-extrabold uppercase">
                                            {rep.target_type === "recipe" ? "Resep" : "Ulasan"}
                                        </span>
                                        {rep.recipe_title ? (
                                            <span className="font-display text-xs font-black uppercase text-foreground">
                                                {rep.recipe_title}
                                            </span>
                                        ) : (
                                            <span className="text-xs font-semibold text-muted-foreground">
                                                Target: {rep.target_id}
                                            </span>
                                        )}
                                        <span
                                            className={`px-2 py-0.5 font-display text-[11px] font-extrabold uppercase ${
                                                rep.status === "pending"
                                                    ? "bg-primary text-foreground"
                                                    : rep.status === "resolved_hidden"
                                                      ? "bg-destructive text-white"
                                                      : "bg-muted text-muted-foreground"
                                            }`}
                                        >
                                            {rep.status === "pending"
                                                ? "Menunggu"
                                                : rep.status === "resolved_hidden"
                                                  ? "Disembunyikan"
                                                  : "Diabaikan"}
                                        </span>
                                    </div>
                                    <p className="text-sm font-medium text-foreground">
                                        Alasan: {rep.reason}
                                    </p>
                                    {rep.target_text && (
                                        <p className="line-clamp-2 text-xs text-muted-foreground">
                                            {rep.target_type === "review" ? "Ulasan: " : "Deskripsi: "}
                                            {rep.target_text}
                                        </p>
                                    )}
                                </div>

                                <div className="flex shrink-0 flex-wrap gap-2">
                                    {rep.recipe_id && (
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                            className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                        >
                                            <Link href={`/recipes/${rep.recipe_id}`}>
                                                <ExternalLink className="h-4 w-4" />
                                                Lihat Resep
                                            </Link>
                                        </Button>
                                    )}
                                    {rep.status === "pending" && (
                                        <>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    void handleResolveReport(rep.id, "dismiss")
                                                }
                                                className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                            >
                                                <CheckCircle2 className="h-4 w-4" />
                                                Abaikan
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="sm"
                                                onClick={() =>
                                                    void handleResolveReport(rep.id, "hide")
                                                }
                                                className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                            >
                                                <EyeOff className="h-4 w-4" />
                                                Sembunyikan Target
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </TabsContent>

                {/* Tab 2: Kelola Resep */}
                <TabsContent value="resep" className="mt-6 space-y-4">
                    <div className="relative max-w-md">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={recipeQuery}
                            onChange={(e) => setRecipeQuery(e.target.value)}
                            placeholder="Cari judul resep atau penulis..."
                            className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50 pl-9"
                        />
                    </div>
                    {recipes
                        .filter((r) => {
                            const q = recipeQuery.trim().toLowerCase();
                            if (!q) return true;
                            return (
                                r.title.toLowerCase().includes(q) ||
                                r.author_name.toLowerCase().includes(q) ||
                                r.category_name.toLowerCase().includes(q)
                            );
                        })
                        .map((rec) => (
                            <div
                                key={rec.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E2D8] bg-white p-5 shadow-sm"
                            >
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-display text-base font-black uppercase">
                                            {rec.title}
                                        </h3>
                                        <span className="border border-foreground bg-muted px-2 py-0.5 font-display text-[11px] font-extrabold uppercase">
                                            {rec.category_name}
                                        </span>
                                        {rec.visibility_status === "hidden" && (
                                            <span className="bg-destructive px-2 py-0.5 font-display text-[11px] font-extrabold uppercase text-white">
                                                Disembunyikan
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Oleh {rec.author_name} · ★ ({rec.avg_rating > 0 ? rec.avg_rating.toFixed(1) : "Baru"})
                                    </p>
                                </div>
                                <div className="flex shrink-0 flex-wrap gap-2">
                                    <Button
                                        asChild
                                        variant="outline"
                                        size="sm"
                                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                    >
                                        <Link href={`/recipes/${rec.id}`}>
                                            <ExternalLink className="h-3.5 w-3.5" />
                                            Lihat
                                        </Link>
                                    </Button>
                                    <Button
                                        asChild
                                        variant="outline"
                                        size="sm"
                                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                    >
                                        <Link href={`/recipes/${rec.id}/edit`}>
                                            <Edit className="h-3.5 w-3.5" />
                                            Edit
                                        </Link>
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => void handleDeleteRecipe(rec)}
                                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Hapus
                                    </Button>
                                </div>
                            </div>
                        ))}
                </TabsContent>

                {/* Tab 3: Kelola Kategori */}
                <TabsContent value="kategori" className="mt-6 grid gap-8 lg:grid-cols-12">
                    <form
                        onSubmit={(e) => void handleSaveCategory(e)}
                        noValidate
                        className="h-fit space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm lg:col-span-5"
                    >
                        <h2 className="flex items-center gap-2 font-display text-lg font-black uppercase">
                            <FolderPlus className="h-5 w-5" />
                            {editingCategoryId ? "Edit Kategori" : "Tambah Kategori"}
                        </h2>
                        <div className="space-y-1.5">
                            <Label htmlFor="cat-name" className="font-bold">
                                Nama Kategori
                            </Label>
                            <Input
                                id="cat-name"
                                value={catName}
                                onChange={(e) => setCatName(e.target.value)}
                                placeholder="Misal: Olahan Tahu"
                                className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                            />
                            {catErrors.name && (
                                <p className="text-xs font-semibold text-destructive">
                                    {catErrors.name}
                                </p>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="cat-desc" className="font-bold">
                                Deskripsi
                            </Label>
                            <Textarea
                                id="cat-desc"
                                value={catDesc}
                                onChange={(e) => setCatDesc(e.target.value)}
                                placeholder="Deskripsi singkat kategori..."
                                rows={3}
                                className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                            />
                            {catErrors.description && (
                                <p className="text-xs font-semibold text-destructive">
                                    {catErrors.description}
                                </p>
                            )}
                        </div>
                        <div className="flex gap-2">
                            {editingCategoryId && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setEditingCategoryId(null);
                                        setCatName("");
                                        setCatDesc("");
                                    }}
                                    className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                >
                                    Batal
                                </Button>
                            )}
                            <Button
                                type="submit"
                                disabled={savingCategory}
                                className="rounded-xl border border-[#DCD6CA] bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                            >
                                {editingCategoryId ? "Simpan Perubahan" : "Tambah Kategori"}
                            </Button>
                        </div>
                    </form>

                    <div className="space-y-3 lg:col-span-7">
                        {categories.map((cat) => (
                            <div
                                key={cat.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50 p-4"
                            >
                                <div>
                                    <h3 className="font-display text-base font-black uppercase">
                                        {cat.name}
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        {cat.description}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleStartEditCategory(cat)}
                                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                    >
                                        <Edit className="h-3.5 w-3.5" />
                                        Edit
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => void handleDeleteCategory(cat.id)}
                                        className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Hapus
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </TabsContent>

                {/* Tab 3: Kelola Pengguna */}
                <TabsContent value="pengguna" className="mt-6 space-y-3">
                    {users.map((usr) => (
                        <div
                            key={usr.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E2D8] bg-white p-5 shadow-sm"
                        >
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCD6CA] bg-muted">
                                    <Users className="h-4 w-4" />
                                </span>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <p className="font-display text-sm font-black uppercase">
                                            {usr.name}
                                        </p>
                                        {usr.is_blocked && (
                                            <span className="bg-destructive px-2 py-0.5 font-display text-[10px] font-extrabold uppercase text-white">
                                                Diblokir
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground">{usr.email}</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Label
                                    htmlFor={`role-${usr.id}`}
                                    className="font-display text-xs font-extrabold uppercase text-muted-foreground"
                                >
                                    Peran:
                                </Label>
                                <select
                                    id={`role-${usr.id}`}
                                    value={usr.role}
                                    onChange={(e) =>
                                        void handleChangeUserRole(
                                            usr.id,
                                            e.target.value as Role
                                        )
                                    }
                                    className="h-9 rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50 px-2.5 font-display text-xs font-extrabold uppercase"
                                >
                                    <option value="visitor">Visitor</option>
                                    <option value="member">Member</option>
                                    <option value="admin">Admin</option>
                                </select>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={currentUser?.id === usr.id}
                                    onClick={() => setEditingCredsUser(usr)}
                                    className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                >
                                    <KeyRound className="h-3.5 w-3.5" />
                                    Email / Password
                                </Button>
                                <Button
                                    type="button"
                                    variant={usr.is_blocked ? "outline" : "destructive"}
                                    size="sm"
                                    disabled={currentUser?.id === usr.id}
                                    onClick={() => void handleToggleUserBlocked(usr)}
                                    className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                                >
                                    <Ban className="h-3.5 w-3.5" />
                                    {usr.is_blocked ? "Buka Blokir" : "Blokir"}
                                </Button>
                            </div>
                        </div>
                    ))}
                </TabsContent>
            </Tabs>

            <AdminEditCredentialsDialog
                targetUser={editingCredsUser}
                open={Boolean(editingCredsUser)}
                onOpenChange={(open) => {
                    if (!open) setEditingCredsUser(null);
                }}
                onUpdated={(updated) => {
                    setUsers((prev) =>
                        prev.map((u) => (u.id === updated.id ? updated : u))
                    );
                }}
            />

            <Dialog
                open={Boolean(rejectTarget)}
                onOpenChange={(open) => {
                    if (!open) setRejectTarget(null);
                }}
            >
                <DialogContent className="rounded-xl border border-[#DCD6CA] bg-white sm:rounded-xl">
                    <DialogHeader>
                        <DialogTitle className="font-display text-xl font-black uppercase">
                            Tolak Resep
                        </DialogTitle>
                        <DialogDescription>
                            Berikan alasan penolakan untuk resep{" "}
                            <span className="font-semibold text-foreground">
                                {rejectTarget?.title}
                            </span>
                            . Alasan ini akan dikirim sebagai notifikasi ke penulis.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={(e) => void handleRejectRecipe(e)} className="space-y-4">
                        <Textarea
                            value={rejectNote}
                            onChange={(e) => setRejectNote(e.target.value)}
                            placeholder="Contoh: Bahan dan langkah memasak belum lengkap..."
                            rows={3}
                            className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                        />
                        <DialogFooter className="gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setRejectTarget(null)}
                                className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={Boolean(moderatingId)}
                                className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                            >
                                {moderatingId ? "Memproses..." : "Tolak Resep"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
