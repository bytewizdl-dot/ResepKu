"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { registerSchema, zodFieldErrors } from "@/lib/validation";

function RegisterFormContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get("redirect") || "/";
    const { register } = useAuth();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [apiError, setApiError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setApiError(null);
        const parsed = registerSchema.safeParse({ name, email, password });
        if (!parsed.success) {
            setErrors(zodFieldErrors(parsed.error));
            return;
        }
        setErrors({});
        setSubmitting(true);
        try {
            const user = await register(parsed.data);
            toast.success(`Akun ${user.name} berhasil dibuat!`);
            router.push(redirectTo);
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : "Gagal mendaftarkan akun.";
            setApiError(msg);
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="container mx-auto max-w-md px-4 py-12">
            <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm shadow-[6px_6px_0_0_hsl(var(--ink))] sm:p-8">
                <p className="bb-eyebrow">Gabung Komunitas</p>
                <h1 className="bb-heading mt-1 text-3xl">
                    <span className="bb-underline">Daftar Akun</span>
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Buat akun gratis untuk menyimpan resep favorit dan berbagi menu kosan.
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
                        <Label htmlFor="reg-name" className="font-bold">
                            Nama Lengkap
                        </Label>
                        <Input
                            id="reg-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Nama panggilan atau lengkap"
                            className="rounded-xl border border-[#DCD6CA]"
                        />
                        {errors.name && (
                            <p className="text-xs font-semibold text-destructive">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="reg-email" className="font-bold">
                            Email
                        </Label>
                        <Input
                            id="reg-email"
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
                        <Label htmlFor="reg-password" className="font-bold">
                            Kata Sandi
                        </Label>
                        <Input
                            id="reg-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimal 6 karakter"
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
                        {submitting ? "Mendaftar..." : "Daftar Sekarang"}
                    </Button>
                </form>

                <p className="mt-6 text-center text-sm text-muted-foreground">
                    Sudah punya akun?{" "}
                    <Link
                        href={`/login${redirectTo !== "/" ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`}
                        className="font-bold text-foreground underline decoration-primary decoration-2 underline-offset-4"
                    >
                        Masuk di sini
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default function RegisterPage() {
    return (
        <Suspense fallback={<div className="container mx-auto max-w-md px-4 py-12" />}>
            <RegisterFormContent />
        </Suspense>
    );
}
