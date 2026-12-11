"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
    ArrowDown,
    Bookmark,
    Calendar,
    Check,
    Clock,
    Edit,
    Flag,
    Trash2,
    Users,
} from "lucide-react";
import { toast } from "sonner";
import { RecipeImage } from "@/components/RecipeImage";
import { StarRating } from "@/components/StarRating";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import {
    ApiError,
    createReport,
    createReview,
    deleteRecipe,
    deleteReview,
    getFavoriteIds,
    getRecipeById,
    getReviews,
    toggleFavorite,
} from "@/lib/api";
import { reportSchema, reviewSchema, zodFieldErrors } from "@/lib/validation";
import type { Recipe, Review } from "@/types";

function formatQty(qty: number): string {
    if (Number.isInteger(qty)) return String(qty);
    return Number(qty.toFixed(2)).toString();
}

export default function RecipeDetailPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const { user, role } = useAuth();
    const recipeId = params.id;

    const [recipe, setRecipe] = useState<Recipe | null>(null);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [isFavorited, setIsFavorited] = useState(false);
    const [loading, setLoading] = useState(true);

    // 1x / 2x scaler
    const [multiplier, setMultiplier] = useState<1 | 2>(1);

    // Tap-to-check states
    const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
    const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

    // Review form
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState("");
    const [reviewError, setReviewError] = useState<string | null>(null);
    const [submittingReview, setSubmittingReview] = useState(false);

    // Report modal
    const [reportOpen, setReportOpen] = useState(false);
    const [reportTarget, setReportTarget] = useState<{
        id: string;
        type: "recipe" | "review";
        label?: string;
    } | null>(null);
    const [reportReason, setReportReason] = useState("");
    const [reportError, setReportError] = useState<string | null>(null);
    const [submittingReport, setSubmittingReport] = useState(false);

    const loadDetail = useCallback(async () => {
        setLoading(true);
        try {
            const [rec, revs, favIds] = await Promise.all([
                getRecipeById(recipeId),
                getReviews(recipeId),
                role !== "visitor" ? getFavoriteIds() : Promise.resolve([]),
            ]);
            setRecipe(rec);
            setReviews(revs);
            setIsFavorited(favIds.includes(recipeId));
        } finally {
            setLoading(false);
        }
    }, [recipeId, role]);

    useEffect(() => {
        void loadDetail();
    }, [loadDetail]);

    const redirectToLogin = () => {
        router.push(`/login?redirect=${encodeURIComponent(`/recipes/${recipeId}`)}`);
    };

    const handleToggleFavorite = async () => {
        if (role === "visitor") {
            redirectToLogin();
            return;
        }
        try {
            const next = await toggleFavorite(recipeId);
            setIsFavorited(next);
            toast.success(next ? "Disimpan ke Favorit!" : "Dihapus dari Favorit");
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                redirectToLogin();
                return;
            }
            toast.error(err instanceof Error ? err.message : "Gagal memperbarui favorit.");
        }
    };

    const handleOpenReport = (target: {
        id: string;
        type: "recipe" | "review";
        label?: string;
    }) => {
        if (role === "visitor") {
            redirectToLogin();
            return;
        }
        if (target.type === "recipe" && user?.id && recipe?.author_id === user.id) {
            toast.error("Kamu tidak dapat melaporkan resep milikmu sendiri.");
            return;
        }
        if (
            target.type === "review" &&
            user?.id &&
            reviews.some((r) => r.id === target.id && r.user_id === user.id)
        ) {
            toast.error("Kamu tidak dapat melaporkan ulasan milikmu sendiri.");
            return;
        }
        setReportTarget(target);
        setReportReason("");
        setReportError(null);
        setReportOpen(true);
    };

    const handleSubmitReport = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!reportTarget) return;
        const parsed = reportSchema.safeParse({
            target_id: reportTarget.id,
            target_type: reportTarget.type,
            reason: reportReason,
        });
        if (!parsed.success) {
            const errs = zodFieldErrors(parsed.error);
            setReportError(errs.reason ?? "Alasan laporan tidak valid.");
            return;
        }
        setReportError(null);
        setSubmittingReport(true);
        try {
            await createReport(parsed.data);
            toast.success("Laporan terkirim. Terima kasih telah membantu menjaga Resepku.");
            setReportReason("");
            setReportOpen(false);
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                redirectToLogin();
                return;
            }
            toast.error(err instanceof Error ? err.message : "Gagal mengirim laporan.");
        } finally {
            setSubmittingReport(false);
        }
    };

    const handleSubmitReview = async (e: React.FormEvent) => {
        e.preventDefault();
        if (role === "visitor") {
            redirectToLogin();
            return;
        }
        if (user?.id && recipe?.author_id === user.id) {
            toast.error("Pemilik resep tidak dapat mengulas resepnya sendiri.");
            return;
        }
        const parsed = reviewSchema.safeParse({
            rating: reviewRating,
            comment: reviewComment,
        });
        if (!parsed.success) {
            const errs = zodFieldErrors(parsed.error);
            setReviewError(errs.comment ?? errs.rating ?? "Ulasan tidak valid.");
            return;
        }
        setReviewError(null);
        setSubmittingReview(true);
        try {
            const created = await createReview(recipeId, parsed.data);
            setReviews((prev) => [
                created,
                ...prev.filter((r) => r.id !== created.id && r.user_id !== created.user_id),
            ]);
            setReviewComment("");
            setReviewRating(5);
            const refreshed = await getRecipeById(recipeId);
            if (refreshed) setRecipe(refreshed);
            toast.success("Ulasan berhasil disimpan!");
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                redirectToLogin();
                return;
            }
            toast.error(err instanceof Error ? err.message : "Gagal mengirim ulasan.");
        } finally {
            setSubmittingReview(false);
        }
    };

    const handleDeleteRecipe = async () => {
        if (!recipe) return;
        if (!window.confirm(`Hapus resep "${recipe.title}" secara permanen?`)) {
            return;
        }
        try {
            await deleteRecipe(recipe.id);
            toast.success("Resep berhasil dihapus.");
            router.push("/recipes");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Gagal menghapus resep.");
        }
    };

    const handleDeleteReview = async (reviewId: string) => {
        if (!window.confirm("Hapus ulasan ini?")) {
            return;
        }
        try {
            await deleteReview(reviewId, recipeId);
            setReviews((prev) => prev.filter((r) => r.id !== reviewId));
            const refreshed = await getRecipeById(recipeId);
            if (refreshed) setRecipe(refreshed);
            toast.success("Ulasan berhasil dihapus.");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Gagal menghapus ulasan.");
        }
    };

    if (loading) {
        return (
            <div className="container mx-auto max-w-4xl px-4 py-10">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="mt-4 aspect-[4/3] w-full" />
                <Skeleton className="mt-6 h-64 w-full" />
            </div>
        );
    }

    if (!recipe) {
        return (
            <div className="container mx-auto max-w-2xl px-4 py-16 text-center">
                <h1 className="bb-heading text-3xl">Resep Tidak Ditemukan</h1>
                <p className="mt-2 text-muted-foreground">
                    Resep yang kamu cari mungkin sudah dihapus atau disembunyikan.
                </p>
                <Button
                    asChild
                    className="mt-6 border-2 border-foreground bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                >
                    <Link href="/recipes">Kembali ke Jelajah Resep</Link>
                </Button>
            </div>
        );
    }

    const isOwner = Boolean(user && user.id === recipe.author_id);
    const canEdit = role === "admin" || (role === "member" && isOwner);

    return (
        <article className="container mx-auto max-w-4xl px-4 py-8 pb-24 md:py-12">
            {/* Sticky Mobile "Langsung ke Resep" Button */}
            <div className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 md:hidden">
                <a
                    href="#kartu-resep"
                    className="inline-flex items-center gap-2 border-2 border-foreground bg-primary px-5 py-3 font-display text-xs font-black uppercase tracking-wide text-foreground shadow-[4px_4px_0_0_hsl(var(--ink))]"
                >
                    <ArrowDown className="h-4 w-4" />
                    Langsung ke Resep
                </a>
            </div>

            {/* Editorial Header */}
            {recipe.visibility_status !== "published" && (
                <div
                    className={`mb-6 rounded-2xl border p-4 text-sm ${
                        recipe.visibility_status === "pending"
                            ? "border-amber-300 bg-amber-50 text-amber-900"
                            : "border-destructive/40 bg-destructive/10 text-destructive"
                    }`}
                >
                    <p className="font-display text-xs font-black uppercase">
                        {recipe.visibility_status === "pending"
                            ? "Menunggu Verifikasi Admin"
                            : recipe.visibility_status === "rejected"
                              ? "Resep Ditolak oleh Admin"
                              : "Resep Disembunyikan"}
                    </p>
                    <p className="mt-1 text-xs">
                        {recipe.visibility_status === "pending"
                            ? "Resep ini sedang dalam antrean moderasi admin dan belum tampil untuk publik."
                            : recipe.visibility_status === "rejected"
                              ? `Alasan penolakan: ${recipe.moderation_note || "Resep belum memenuhi pedoman komunitas."} Kamu dapat mengedit resep ini untuk mengajukan ulang.`
                              : "Resep ini disembunyikan oleh moderator dan tidak tampil di halaman publik."}
                    </p>
                </div>
            )}

            <header>
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href={`/recipes?category=${encodeURIComponent(recipe.category_id)}`}
                        className="border-2 border-foreground bg-primary px-2.5 py-0.5 font-display text-xs font-extrabold uppercase tracking-wide text-foreground"
                    >
                        {recipe.category_name}
                    </Link>
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Oleh {recipe.author_name}
                    </span>
                    {recipe.created_at && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                            <Calendar className="h-3.5 w-3.5" />
                            Dibuat{" "}
                            {new Date(recipe.created_at).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                            })}
                        </span>
                    )}
                </div>

                <h1 className="bb-heading mt-3 text-3xl leading-tight sm:text-5xl">
                    {recipe.title}
                </h1>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
                    {recipe.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y-2 border-foreground py-3">
                    <div className="flex flex-wrap items-center gap-5 text-sm font-bold">
                        <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-4 w-4" />
                            {recipe.cook_time_minutes} Menit
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Users className="h-4 w-4" />
                            {recipe.servings * multiplier} Porsi
                        </span>
                        <StarRating
                            rating={recipe.avg_rating}
                            reviewCount={reviews.length}
                            size="md"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant={isFavorited ? "default" : "outline"}
                            size="sm"
                            onClick={() => void handleToggleFavorite()}
                            className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                        >
                            <Bookmark
                                className={`h-4 w-4 ${isFavorited ? "fill-foreground" : ""}`}
                            />
                            {isFavorited ? "Tersimpan" : "Simpan Favorit"}
                        </Button>

                        {!isOwner && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    handleOpenReport({
                                        id: recipeId,
                                        type: "recipe",
                                        label: recipe.title,
                                    })
                                }
                                className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                            >
                                <Flag className="h-4 w-4" />
                                Laporkan
                            </Button>
                        )}

                        {canEdit && (
                            <>
                                <Button
                                    asChild
                                    variant="outline"
                                    size="sm"
                                    className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                                >
                                    <Link href={`/recipes/${recipe.id}/edit`}>
                                        <Edit className="h-4 w-4" />
                                        Edit
                                    </Link>
                                </Button>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => void handleDeleteRecipe()}
                                    className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                                >
                                    <Trash2 className="h-4 w-4" />
                                    Hapus
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* Hero 4:3 Image */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-[#E7E2D8] shadow-sm">
                <RecipeImage
                    src={recipe.image_url}
                    alt={recipe.title}
                    categoryName={recipe.category_name}
                />
            </div>

            {/* Recipe Card (Ingredients & Steps) */}
            <section
                id="kartu-resep"
                className="mt-10 scroll-mt-24 overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white shadow-sm"
            >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2D8] bg-gradient-to-r from-primary/90 to-amber-300/80 px-6 py-4">
                    <div>
                        <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.18em] text-foreground/80">
                            Kartu Resep Praktis
                        </p>
                        <h2 className="font-display text-2xl font-black uppercase text-foreground">
                            Bahan &amp; Langkah Memasak
                        </h2>
                    </div>

                    {/* 1x / 2x Servings Scaler */}
                    <div
                        className="flex items-center gap-1 border-2 border-foreground bg-white p-1"
                        role="group"
                        aria-label="Pengali porsi"
                    >
                        <span className="px-2 font-display text-xs font-extrabold uppercase text-muted-foreground">
                            Porsi:
                        </span>
                        {([1, 2] as const).map((factor) => (
                            <button
                                key={factor}
                                type="button"
                                onClick={() => setMultiplier(factor)}
                                className={`px-3 py-1 font-display text-xs font-black uppercase transition-colors ${
                                    multiplier === factor
                                        ? "bg-foreground text-white"
                                        : "text-foreground hover:bg-muted"
                                }`}
                            >
                                {factor}x ({recipe.servings * factor})
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid divide-y divide-[#E7E2D8] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                    {/* Tap-to-check Ingredients */}
                    <div className="p-6 lg:sticky lg:top-20 lg:col-span-5 lg:self-start">
                        <div className="flex items-center justify-between">
                            <h3 className="font-display text-lg font-black uppercase">
                                Bahan-Bahan
                            </h3>
                            <span className="text-xs font-semibold text-muted-foreground">
                                Ketuk untuk centang
                            </span>
                        </div>

                        <ul className="mt-4 space-y-2">
                            {recipe.ingredients.map((ing) => {
                                const checked = Boolean(checkedIngredients[ing.id]);
                                return (
                                    <li key={ing.id}>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCheckedIngredients((prev) => ({
                                                    ...prev,
                                                    [ing.id]: !prev[ing.id],
                                                }))
                                            }
                                            className={`flex w-full items-start gap-3 border p-2.5 text-left transition-colors ${
                                                checked
                                                    ? "border-border bg-muted/60 text-muted-foreground line-through"
                                                    : "border-border bg-white hover:bg-accent/50"
                                            }`}
                                        >
                                            <span
                                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border-2 border-foreground ${
                                                    checked ? "bg-primary text-foreground" : "bg-white"
                                                }`}
                                            >
                                                {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                            </span>
                                            <span className="text-sm leading-snug">
                                                <strong className="font-bold">
                                                    {formatQty(ing.qty * multiplier)} {ing.unit}
                                                </strong>{" "}
                                                {ing.name}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    {/* Tap-to-check Steps */}
                    <div className="p-6 lg:col-span-7">
                        <div className="flex items-center justify-between">
                            <h3 className="font-display text-lg font-black uppercase">
                                Langkah Memasak
                            </h3>
                            <span className="text-xs font-semibold text-muted-foreground">
                                Ketuk jika selesai
                            </span>
                        </div>

                        <ol className="mt-4 space-y-3">
                            {recipe.steps.map((step) => {
                                const checked = Boolean(checkedSteps[step.id]);
                                return (
                                    <li key={step.id}>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCheckedSteps((prev) => ({
                                                    ...prev,
                                                    [step.id]: !prev[step.id],
                                                }))
                                            }
                                            className={`flex w-full items-start gap-3.5 border p-3.5 text-left transition-colors ${
                                                checked
                                                    ? "border-border bg-muted/60 text-muted-foreground"
                                                    : "border-border bg-white hover:bg-accent/50"
                                            }`}
                                        >
                                            <span
                                                className={`flex h-7 w-7 shrink-0 items-center justify-center border-2 border-foreground font-display text-xs font-black ${
                                                    checked
                                                        ? "bg-primary text-foreground"
                                                        : "bg-foreground text-white"
                                                }`}
                                            >
                                                {checked ? (
                                                    <Check className="h-4 w-4 stroke-[3]" />
                                                ) : (
                                                    step.step_number
                                                )}
                                            </span>
                                            <p
                                                className={`text-sm leading-relaxed sm:text-base ${
                                                    checked ? "line-through" : "text-foreground"
                                                }`}
                                            >
                                                {step.instruction}
                                            </p>
                                        </button>
                                    </li>
                                );
                            })}
                        </ol>
                    </div>
                </div>
            </section>

            {/* Reviews Section */}
            <section id="ulasan" className="mt-12 scroll-mt-24 border-t-2 border-foreground pt-8">
                <h2 className="bb-heading text-2xl">
                    <span className="bb-underline">Ulasan Anak Kos ({reviews.length})</span>
                </h2>

                {/* Review Form */}
                {isOwner ? (
                    <div className="mt-6 rounded-2xl border border-[#E7E2D8] bg-[#FAF9F6] p-4 text-sm text-muted-foreground">
                        Pemilik resep tidak dapat memberikan ulasan pada resepnya sendiri.
                    </div>
                ) : (
                    <form
                        onSubmit={(e) => void handleSubmitReview(e)}
                        className="mt-6 rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Label className="font-display text-sm font-extrabold uppercase">
                                Tulis Ulasanmu
                            </Label>
                            <StarRating
                                rating={reviewRating}
                                interactive
                                size="md"
                                onChange={setReviewRating}
                            />
                        </div>
                        <Textarea
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            placeholder={
                                role === "visitor"
                                    ? "Masuk terlebih dahulu untuk menulis ulasan..."
                                    : "Bagaimana rasanya? Ada tips hemat tambahan?"
                            }
                            rows={3}
                            className="mt-3 border-2 border-foreground bg-white"
                        />
                        {reviewError && (
                            <p className="mt-1.5 text-xs font-semibold text-destructive">
                                {reviewError}
                            </p>
                        )}
                        <div className="mt-3 flex justify-end">
                            <Button
                                type="submit"
                                disabled={submittingReview}
                                className="border-2 border-foreground bg-primary font-display text-xs font-extrabold uppercase text-foreground hover:bg-primary/90"
                            >
                                {role === "visitor"
                                    ? "Masuk untuk Mengulas"
                                    : submittingReview
                                      ? "Mengirim..."
                                      : "Kirim Ulasan"}
                            </Button>
                        </div>
                    </form>
                )}

                {/* Review List */}
                <div className="mt-6 space-y-4">
                    {reviews.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Belum ada ulasan. Jadilah yang pertama mencoba resep ini!
                        </p>
                    ) : (
                        reviews.map((rev) => {
                            const isReviewOwner = Boolean(user && user.id === rev.user_id);
                            const canDeleteReview = Boolean(
                                user && (isReviewOwner || role === "admin")
                            );
                            return (
                                <div
                                    key={rev.id}
                                    className="rounded-2xl border border-[#E7E2D8] bg-white p-5 shadow-xs"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-display text-sm font-extrabold uppercase">
                                            {rev.user_name}
                                        </span>
                                        <div className="flex items-center gap-3">
                                            <StarRating rating={rev.rating} />
                                            {!isReviewOwner && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleOpenReport({
                                                            id: rev.id,
                                                            type: "review",
                                                            label: rev.user_name,
                                                        })
                                                    }
                                                    aria-label={`Laporkan ulasan ${rev.user_name}`}
                                                    className="h-7 px-2 text-xs font-bold text-muted-foreground hover:bg-amber-50 hover:text-foreground"
                                                >
                                                    <Flag className="h-3.5 w-3.5" />
                                                    Laporkan
                                                </Button>
                                            )}
                                            {canDeleteReview && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => void handleDeleteReview(rev.id)}
                                                    aria-label={`Hapus ulasan ${rev.user_name}`}
                                                    className="h-7 px-2 text-xs font-bold text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Hapus
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                    <p className="mt-2 text-sm text-foreground">{rev.comment}</p>
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        {new Date(rev.created_at).toLocaleDateString("id-ID", {
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                        })}
                                    </p>
                                </div>
                            );
                        })
                    )}
                </div>
            </section>

            {/* Report Modal */}
            <Dialog open={reportOpen} onOpenChange={setReportOpen}>
                <DialogContent className="border-2 border-foreground bg-white sm:rounded-none">
                    <DialogHeader>
                        <DialogTitle className="font-display text-xl font-black uppercase">
                            {reportTarget?.type === "review"
                                ? "Laporkan Ulasan"
                                : "Laporkan Resep"}
                        </DialogTitle>
                        <DialogDescription>
                            {reportTarget?.type === "review"
                                ? `Beri tahu moderator jika ulasan dari ${reportTarget.label ?? "pengguna"} mengandung kata-kata kasar, spam, atau konten tidak pantas.`
                                : "Beri tahu moderator jika resep ini mengandung konten tidak pantas, spam, atau informasi yang keliru."}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={(e) => void handleSubmitReport(e)}>
                        <Textarea
                            value={reportReason}
                            onChange={(e) => setReportReason(e.target.value)}
                            placeholder="Tuliskan alasan laporan..."
                            rows={4}
                            className="border-2 border-foreground"
                        />
                        {reportError && (
                            <p className="mt-1.5 text-xs font-semibold text-destructive">
                                {reportError}
                            </p>
                        )}
                        <DialogFooter className="mt-4 gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setReportOpen(false)}
                                className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={submittingReport}
                                variant="destructive"
                                className="border-2 border-foreground font-display text-xs font-extrabold uppercase"
                            >
                                {submittingReport ? "Mengirim..." : "Kirim Laporan"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </article>
    );
}
