"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    Bell,
    CheckCheck,
    ChevronDown,
    LogOut,
    Menu,
    Plus,
    ShieldCheck,
    User as UserIcon,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";
import {
    getNotifications,
    markAllNotificationsRead,
    markNotificationRead,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import type { NotificationItem, Role } from "@/types";

const NAV_LINKS = [
    { href: "/", label: "Beranda" },
    { href: "/recipes", label: "Jelajah Resep" },
    { href: "/categories", label: "Kategori" },
];

const DEMO_ROLES: { value: Role; label: string }[] = [
    { value: "visitor", label: "Visitor" },
    { value: "member", label: "Member" },
    { value: "admin", label: "Admin" },
];

export function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const { user, role, isOfflineDemo, logout, switchDemoRole } = useAuth();
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const loadNotifications = useCallback(async () => {
        if (!user || role === "visitor") {
            setNotifications([]);
            setUnreadCount(0);
            return;
        }
        try {
            const res = await getNotifications();
            setNotifications(res.items);
            setUnreadCount(res.unread_count);
        } catch {
            // ignore transient errors in navbar
        }
    }, [user, role]);

    useEffect(() => {
        void loadNotifications();
    }, [loadNotifications, pathname]);

    useEffect(() => {
        if (!user || role === "visitor") return;
        const handleFocus = () => {
            void loadNotifications();
        };
        window.addEventListener("focus", handleFocus);
        const timer = window.setInterval(() => {
            void loadNotifications();
        }, 30000);
        return () => {
            window.removeEventListener("focus", handleFocus);
            window.clearInterval(timer);
        };
    }, [user, role, loadNotifications]);

    const handleNotificationClick = async (notif: NotificationItem) => {
        if (!notif.is_read) {
            try {
                await markNotificationRead(notif.id);
                setNotifications((prev) =>
                    prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
                );
                setUnreadCount((c) => Math.max(0, c - 1));
            } catch {
                // ignore
            }
        }
        if (role === "admin") {
            if (notif.type === "recipe_pending") {
                router.push("/admin?tab=moderasi-resep");
                return;
            }
            if (notif.type === "review_reported" || notif.type === "recipe_reported") {
                router.push("/admin?tab=laporan");
                return;
            }
        }
        if (notif.recipe_id) {
            router.push(
                notif.type === "recipe_reviewed"
                    ? `/recipes/${notif.recipe_id}#ulasan`
                    : `/recipes/${notif.recipe_id}`
            );
        } else {
            router.push("/profile");
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await markAllNotificationsRead();
            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
            setUnreadCount(0);
        } catch {
            // ignore
        }
    };

    const handleLogout = async () => {
        await logout();
        router.push("/");
    };

    return (
        <header className="sticky top-0 z-40 border-b border-[#E7E2D8] bg-white/95 shadow-sm backdrop-blur-sm">
            {/* Compact offline demo bar */}
            {isOfflineDemo && (
                <div className="border-b border-foreground/20 bg-neutral-900 px-4 py-1.5 text-xs text-white">
                    <div className="container mx-auto flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-neutral-300">
                            Mode Demo Offline — Data tersimpan lokal di browser.
                        </span>
                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] uppercase tracking-wider text-neutral-400">
                                Peran:
                            </span>
                            {DEMO_ROLES.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => void switchDemoRole(item.value)}
                                    className={cn(
                                        "px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide transition-colors",
                                        role === item.value
                                            ? "bg-primary text-foreground"
                                            : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                                    )}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4">
                <Logo />

                {/* Desktop Nav */}
                <nav
                    aria-label="Navigasi utama"
                    className="hidden items-center gap-6 md:flex"
                >
                    {NAV_LINKS.map((link) => {
                        const active =
                            link.href === "/"
                                ? pathname === "/"
                                : link.href === "/recipes"
                                  ? pathname === "/recipes" || (pathname.startsWith("/recipes/") && pathname !== "/recipes/new")
                                  : pathname.startsWith(link.href);
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={cn(
                                    "font-display text-sm font-extrabold uppercase tracking-wide transition-colors",
                                    active
                                        ? "bb-underline text-foreground"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                {link.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Desktop Actions */}
                <div className="hidden items-center gap-3 md:flex">
                    {role !== "visitor" && (
                        <>
                            <Button
                                asChild
                                size="sm"
                                className="border-2 border-foreground bg-primary font-display text-xs font-extrabold uppercase tracking-wide text-foreground shadow-[2px_2px_0_0_hsl(var(--ink))] hover:bg-primary/90"
                            >
                                <Link href="/recipes/new">
                                    <Plus className="h-4 w-4" />
                                    Tulis Resep
                                </Link>
                            </Button>

                            <DropdownMenu onOpenChange={(open) => { if (open) void loadNotifications(); }}>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        aria-label="Notifikasi"
                                        className="relative border-2 border-foreground font-display text-xs font-extrabold uppercase"
                                    >
                                        <Bell className="h-4 w-4" />
                                        {unreadCount > 0 && (
                                            <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-black text-white">
                                                {unreadCount > 99 ? "99+" : unreadCount}
                                            </span>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="end"
                                    className="w-80 max-h-96 overflow-y-auto border-2 border-foreground bg-white p-0"
                                >
                                    <div className="flex items-center justify-between border-b border-[#E7E2D8] px-3 py-2.5">
                                        <span className="font-display text-xs font-black uppercase">
                                            Notifikasi ({unreadCount})
                                        </span>
                                        {unreadCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => void handleMarkAllRead()}
                                                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:underline"
                                            >
                                                <CheckCheck className="h-3.5 w-3.5" />
                                                Tandai dibaca
                                            </button>
                                        )}
                                    </div>
                                    {notifications.length === 0 ? (
                                        <div className="p-4 text-center text-xs text-muted-foreground">
                                            Belum ada notifikasi.
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-[#E7E2D8]">
                                            {notifications.map((notif) => (
                                                <button
                                                    key={notif.id}
                                                    type="button"
                                                    onClick={() => void handleNotificationClick(notif)}
                                                    className={cn(
                                                        "w-full px-3 py-2.5 text-left transition-colors hover:bg-[#FAF8F5]",
                                                        !notif.is_read && "bg-amber-50/70"
                                                    )}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span className="font-display text-xs font-extrabold uppercase text-foreground">
                                                            {notif.title}
                                                        </span>
                                                        {!notif.is_read && (
                                                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                                                        )}
                                                    </div>
                                                    <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
                                                        {notif.message}
                                                    </p>
                                                    <p className="mt-1 text-[10px] text-muted-foreground">
                                                        {new Date(notif.created_at).toLocaleDateString("id-ID", {
                                                            day: "numeric",
                                                            month: "short",
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </p>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </>
                    )}

                    {role === "visitor" || !user ? (
                        <div className="flex items-center gap-2">
                            <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="border-2 border-foreground font-display text-xs font-extrabold uppercase tracking-wide"
                            >
                                <Link href="/login">Masuk</Link>
                            </Button>
                            <Button
                                asChild
                                size="sm"
                                className="border-2 border-foreground bg-foreground font-display text-xs font-extrabold uppercase tracking-wide text-white hover:bg-foreground/90"
                            >
                                <Link href="/register">Daftar</Link>
                            </Button>
                        </div>
                    ) : (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="border-2 border-foreground font-display text-xs font-extrabold uppercase tracking-wide"
                                >
                                    <UserIcon className="h-4 w-4" />
                                    <span className="max-w-[130px] truncate">{user.name}</span>
                                    <ChevronDown className="h-3.5 w-3.5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="end"
                                className="w-52 border-2 border-foreground bg-white"
                            >
                                <DropdownMenuLabel className="font-normal">
                                    <p className="font-display text-xs font-extrabold uppercase">
                                        {user.name}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {user.email}
                                    </p>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href="/profile" className="cursor-pointer font-semibold">
                                        <UserIcon className="mr-2 h-4 w-4" />
                                        Profil Saya
                                    </Link>
                                </DropdownMenuItem>
                                {role === "admin" && (
                                    <DropdownMenuItem asChild>
                                        <Link href="/admin" className="cursor-pointer font-semibold">
                                            <ShieldCheck className="mr-2 h-4 w-4" />
                                            Panel Admin
                                        </Link>
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={() => void handleLogout()}
                                    className="cursor-pointer font-semibold text-destructive focus:text-destructive"
                                >
                                    <LogOut className="mr-2 h-4 w-4" />
                                    Keluar
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>

                {/* Mobile Menu */}
                <div className="md:hidden">
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Buka menu navigasi"
                                className="border-2 border-foreground"
                            >
                                <Menu className="h-5 w-5" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="right" className="w-[290px] border-l-2 border-foreground bg-white">
                            <SheetHeader className="text-left">
                                <SheetTitle className="font-display text-lg font-black uppercase">
                                    Menu Resepku
                                </SheetTitle>
                            </SheetHeader>
                            <div className="mt-6 flex flex-col gap-3">
                                {NAV_LINKS.map((link) => (
                                    <SheetClose asChild key={link.href}>
                                        <Link
                                            href={link.href}
                                            className="border-b border-border py-2 font-display text-base font-extrabold uppercase text-foreground"
                                        >
                                            {link.label}
                                        </Link>
                                    </SheetClose>
                                ))}

                                {role !== "visitor" && (
                                    <SheetClose asChild>
                                        <Link
                                            href="/recipes/new"
                                            className="mt-2 inline-flex items-center justify-center gap-2 border-2 border-foreground bg-primary px-4 py-2.5 font-display text-sm font-extrabold uppercase text-foreground"
                                        >
                                            <Plus className="h-4 w-4" />
                                            Tulis Resep
                                        </Link>
                                    </SheetClose>
                                )}

                                <div className="mt-4 border-t border-border pt-4">
                                    {role === "visitor" || !user ? (
                                        <div className="flex flex-col gap-2">
                                            <SheetClose asChild>
                                                <Button
                                                    asChild
                                                    variant="outline"
                                                    className="w-full border-2 border-foreground font-display font-extrabold uppercase"
                                                >
                                                    <Link href="/login">Masuk</Link>
                                                </Button>
                                            </SheetClose>
                                            <SheetClose asChild>
                                                <Button
                                                    asChild
                                                    className="w-full border-2 border-foreground bg-foreground font-display font-extrabold uppercase text-white"
                                                >
                                                    <Link href="/register">Daftar</Link>
                                                </Button>
                                            </SheetClose>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-2">
                                            <div className="mb-2">
                                                <p className="font-display text-sm font-extrabold uppercase">
                                                    {user.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {user.email} ({role})
                                                </p>
                                            </div>
                                            <SheetClose asChild>
                                                <Button
                                                    asChild
                                                    variant="outline"
                                                    className="w-full justify-start border-2 border-foreground font-display text-xs font-extrabold uppercase"
                                                >
                                                    <Link href="/profile">Profil Saya</Link>
                                                </Button>
                                            </SheetClose>
                                            {role === "admin" && (
                                                <SheetClose asChild>
                                                    <Button
                                                        asChild
                                                        variant="outline"
                                                        className="w-full justify-start border-2 border-foreground font-display text-xs font-extrabold uppercase"
                                                    >
                                                        <Link href="/admin">Panel Admin</Link>
                                                    </Button>
                                                </SheetClose>
                                            )}
                                            <SheetClose asChild>
                                                <Button
                                                    variant="destructive"
                                                    onClick={() => void handleLogout()}
                                                    className="w-full justify-start font-display text-xs font-extrabold uppercase"
                                                >
                                                    <LogOut className="mr-2 h-4 w-4" />
                                                    Keluar
                                                </Button>
                                            </SheetClose>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>
            </div>
        </header>
    );
}
