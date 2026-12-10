"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { loginSchema, zodFieldErrors } from "@/lib/validation";

function LoginFormContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get("redirect") || "/";
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [apiError, setApiError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setApiError(null);
        const parsed = loginSchema.safeParse({ email, password });
        if (!parsed.success) {
            setErrors(zodFieldErrors(parsed.error));
            return;
        }
        setErrors({});
        setSubmitting(true);
        try {
            const user = await login(parsed.data);
            toast.success(`Selamat datang kembali, ${user.name}!`);
            router.push(redirectTo);
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : "Email atau kata sandi salah.";
            setApiError(msg);
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const fillDemo = (demoEmail: string) => {
        setEmail(demoEmail);
        setPassword("Password123!");
        setErrors({});
        setApiError(null);
    };

    return (
        <div className="container mx-auto max-w-md px-4 py-12">
            <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm shadow-[6px_6px_0_0_hsl(var(--ink))] sm:p-8">
                <p className="bb-eyebrow">Akun Resepku</p>
                <h1 className="bb-heading mt-1 text-3xl">
                    <span className="bb-underline">Masuk</span>
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Simpan resep favorit, tulis ulasan, dan bagikan kreasi anak kosmu.
                </p>

                {apiError && (
                    <div
                        role="alert"
                        className="mt-4 border-2 border-destructive bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive"
                    >
                        {apiError}
                    </div>
                )}

                <form
                    onSubmit={(e) => void handleSubmit(e)}
                    noValidate
                    className="mt-6 space-y-4"
                >
                    <div className="space-y-1.5">
                        <Label htmlFor="login-email" className="font-bold">
                            Email
                        </Label>
                        <Input
                            id="login-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="nama@email.com"
                            className="rounded-xl border border-[#DCD6CA]"
                        />
                        {errors.email && (
                            <p className="text-xs font-semibold text-destructive">
                                {errors.email}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="login-password" className="font-bold">
                            Kata Sandi
                        </Label>
                        <Input
                            id="login-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="rounded-xl border border-[#DCD6CA]"
                        />
                        {errors.password && (
                            <p className="text-xs font-semibold text-destructive">
                                {errors.password}
                            </p>
                        )}
                    </div>

                    <Button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-xl border border-[#DCD6CA] bg-primary font-display text-sm font-black uppercase text-foreground shadow-[3px_3px_0_0_hsl(var(--ink))] hover:bg-primary/90"
                    >
                        {submitting ? "Memproses..." : "Masuk"}
                    </Button>
                </form>

                {/* Quick Demo Fill */}
                <div className="mt-6 border-t border-border pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Isi Cepat Demo:
                    </p>
                    <div className="mt-2 flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => fillDemo("sari@resepku.id")}
                            className="flex-1 rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                        >
                            Demo Member
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => fillDemo("admin@resepku.id")}
                            className="flex-1 rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                        >
                            Demo Admin
                        </Button>
                    </div>
                </div>

                <p className="mt-6 text-center text-sm text-muted-foreground">
                    Belum punya akun?{" "}
                    <Link
                        href={`/register${redirectTo !== "/" ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`}
                        className="font-bold text-foreground underline decoration-primary decoration-2 underline-offset-4"
                    >
                        Daftar di sini
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="container mx-auto max-w-md px-4 py-12" />}>
            <LoginFormContent />
        </Suspense>
    );
}
