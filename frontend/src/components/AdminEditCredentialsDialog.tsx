"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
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
import { ApiError, adminUpdateUserCredentials } from "@/lib/api";
import { adminUpdateCredentialsSchema, zodFieldErrors } from "@/lib/validation";
import type { User } from "@/types";

interface AdminEditCredentialsDialogProps {
    targetUser: User | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onUpdated: (updated: User) => void;
}

export function AdminEditCredentialsDialog({
    targetUser,
    open,
    onOpenChange,
    onUpdated,
}: AdminEditCredentialsDialogProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open && targetUser) {
            setEmail(targetUser.email);
            setPassword("");
            setErrors({});
        }
    }, [open, targetUser]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!targetUser) return;

        const trimmedEmail = email.trim();
        const emailChanged =
            trimmedEmail !== "" &&
            trimmedEmail.toLowerCase() !== targetUser.email.toLowerCase();

        const parsed = adminUpdateCredentialsSchema.safeParse({
            email: emailChanged ? trimmedEmail : "",
            password,
        });

        if (!parsed.success) {
            setErrors(zodFieldErrors(parsed.error));
            return;
        }

        setErrors({});
        setSaving(true);
        try {
            const updated = await adminUpdateUserCredentials(targetUser.id, {
                ...(emailChanged ? { email: trimmedEmail } : {}),
                ...(password ? { password } : {}),
            });
            onUpdated(updated);
            toast.success(`Kredensial akun ${updated.name} berhasil diperbarui.`);
            onOpenChange(false);
        } catch (err) {
            toast.error(
                err instanceof ApiError
                    ? err.message
                    : "Gagal memperbarui akun pengguna."
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="rounded-xl border border-[#DCD6CA] bg-white sm:rounded-xl">
                <DialogHeader>
                    <DialogTitle className="font-display text-xl font-black uppercase">
                        Ubah Email &amp; Password
                    </DialogTitle>
                    <DialogDescription>
                        Perbarui email atau atur ulang password untuk{" "}
                        <span className="font-semibold text-foreground">
                            {targetUser?.name}
                        </span>{" "}
                        ({targetUser?.role}). Kosongkan password jika hanya ingin mengubah
                        email.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="admin-edit-email" className="font-bold">
                            Email Baru
                        </Label>
                        <Input
                            id="admin-edit-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="nama@email.com"
                            className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                        />
                        {errors.email && (
                            <p className="text-xs font-semibold text-destructive">
                                {errors.email}
                            </p>
                        )}
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="admin-edit-password" className="font-bold">
                            Password Baru (Opsional)
                        </Label>
                        <Input
                            id="admin-edit-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimal 6 karakter"
                            className="rounded-xl border border-[#DCD6CA] bg-[#F7F5F0] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-amber-400/50"
                        />
                        {errors.password && (
                            <p className="text-xs font-semibold text-destructive">
                                {errors.password}
                            </p>
                        )}
                    </div>
                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="rounded-xl border border-[#DCD6CA] font-display text-xs font-extrabold uppercase"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={saving}
                            className="rounded-xl border border-[#DCD6CA] bg-primary font-display text-xs font-extrabold uppercase text-foreground"
                        >
                            {saving ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
