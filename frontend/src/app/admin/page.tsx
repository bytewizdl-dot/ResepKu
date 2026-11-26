"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    CheckCircle2,
    Edit,
    EyeOff,
    FolderPlus,
    ShieldAlert,
    ShieldCheck,
    Trash2,
    Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
    getCategories,
    getReports,
    getUsers,
    resolveReport,
    updateCategory,
    updateUserRole,
} from "@/lib/api";
import { categorySchema, zodFieldErrors } from "@/lib/validation";
import type { Category, Report, ReportAction, Role, User } from "@/types";

export default function AdminPage() {
    const { role, loading: authLoading, isOfflineDemo, switchDemoRole } = useAuth();

    const [reports, setReports] = useState<Report[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);

    // Category form state
    const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
    const [catName, setCatName] = useState("");
    const [catDesc, setCatDesc] = useState("");
    const [catErrors, setCatErrors] = useState<Record<string, string>>({});
    const [savingCategory, setSavingCategory] = useState(false);

    const loadAdminData = useCallback(async () => {
        if (role !== "admin") {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const [reps, cats, usrs] = await Promise.all([
                getReports(),
                getCategories(),
                getUsers(),
            ]);
            setReports(reps);
            setCategories(cats);
            setUsers(usrs);
        } finally {
            setLoading(false);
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
                        className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                    >
                        <Link href="/login?redirect=/admin">Masuk sebagai Admin</Link>
                    </Button>
                    {isOfflineDemo && (
                        <Button
                            type="button"
                            onClick={() => void switchDemoRole("admin")}
                            className="border-2 border-foreground bg-primary font-display text-xs font-extrabold uppercase text-foreground"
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
            <div className="border-b-2 border-foreground pb-6">
                <div className="inline-flex items-center gap-2 border border-foreground bg-primary px-2.5 py-0.5 font-display text-xs font-extrabold uppercase">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Moderasi &amp; Sistem
                </div>
                <h1 className="bb-heading mt-2 text-3xl sm:text-4xl">
                    <span className="bb-underline">Panel Admin</span>
                </h1>
            </div>

            <Tabs defaultValue="laporan" className="mt-8">
                <TabsList className="h-auto flex-wrap rounded-none border-2 border-foreground bg-muted p-1">
                    <TabsTrigger
                        value="laporan"
                        className="rounded-none font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Laporan Masuk ({reports.filter((r) => r.status === "pending").length})
                    </TabsTrigger>
                    <TabsTrigger
                        value="kategori"
                        className="rounded-none font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Kelola Kategori ({categories.length})
                    </TabsTrigger>
                    <TabsTrigger
                        value="pengguna"
                        className="rounded-none font-display text-xs font-extrabold uppercase data-[state=active]:bg-primary data-[state=active]:text-foreground"
                    >
                        Kelola Pengguna ({users.length})
                    </TabsTrigger>
                </TabsList>

                {/* Tab 1: Laporan Masuk */}
                <TabsContent value="laporan" className="mt-6 space-y-4">
                    {loading ? (
                        <Skeleton className="h-48 w-full" />
                    ) : reports.length === 0 ? (
                        <div className="border-2 border-foreground bg-muted/30 p-8 text-center">
                            <p className="font-display text-lg font-black uppercase">
                                Tidak Ada Laporan
                            </p>
                        </div>
                    ) : (
                        reports.map((rep) => (
                            <div
                                key={rep.id}
                                className="flex flex-col justify-between gap-4 border-2 border-foreground bg-white p-5 sm:flex-row sm:items-center"
                            >
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="border border-foreground bg-muted px-2 py-0.5 font-display text-[11px] font-extrabold uppercase">
                                            {rep.target_type === "recipe" ? "Resep" : "Ulasan"}
                                        </span>
                                        <span className="text-xs font-semibold text-muted-foreground">
                                            Target: {rep.target_id}
                                        </span>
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
                                        {rep.reason}
                                    </p>
                                </div>

                                {rep.status === "pending" && (
                                    <div className="flex shrink-0 flex-wrap gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                void handleResolveReport(rep.id, "dismiss")
                                            }
                                            className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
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
                                            className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                                        >
                                            <EyeOff className="h-4 w-4" />
                                            Sembunyikan Target
                                        </Button>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </TabsContent>

                {/* Tab 2: Kelola Kategori */}
                <TabsContent value="kategori" className="mt-6 grid gap-8 lg:grid-cols-12">
                    <form
                        onSubmit={(e) => void handleSaveCategory(e)}
                        noValidate
                        className="h-fit space-y-4 border-2 border-foreground bg-muted/30 p-5 lg:col-span-5"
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
                                className="border-2 border-foreground bg-white"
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
                                className="border-2 border-foreground bg-white"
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
                                    className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                                >
                                    Batal
                                </Button>
                            )}
                            <Button
                                type="submit"
                                disabled={savingCategory}
                                className="border-2 border-foreground bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                            >
                                {editingCategoryId ? "Simpan Perubahan" : "Tambah Kategori"}
                            </Button>
                        </div>
                    </form>

                    <div className="space-y-3 lg:col-span-7">
                        {categories.map((cat) => (
                            <div
                                key={cat.id}
                                className="flex flex-wrap items-center justify-between gap-3 border-2 border-foreground bg-white p-4"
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
                                        className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                                    >
                                        <Edit className="h-3.5 w-3.5" />
                                        Edit
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => void handleDeleteCategory(cat.id)}
                                        className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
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
                            className="flex flex-wrap items-center justify-between gap-4 border-2 border-foreground bg-white p-4"
                        >
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center border-2 border-foreground bg-muted">
                                    <Users className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="font-display text-sm font-black uppercase">
                                        {usr.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">{usr.email}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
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
                                    className="h-9 border-2 border-foreground bg-white px-2.5 font-display text-xs font-extrabold uppercase"
                                >
                                    <option value="visitor">Visitor</option>
                                    <option value="member">Member</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>
                        </div>
                    ))}
                </TabsContent>
            </Tabs>
        </div>
    );
}
