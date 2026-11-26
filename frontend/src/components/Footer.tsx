import Link from "next/link";
import { Logo } from "@/components/Logo";

export function Footer() {
    return (
        <footer className="mt-16 border-t-2 border-foreground bg-foreground text-white">
            <div className="container mx-auto px-4 py-12">
                <div className="grid gap-8 md:grid-cols-3">
                    <div>
                        <Logo inverted />
                        <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-300">
                            Resep masakan anak kos yang praktis, hemat, dan langsung ke inti
                            memasak. Tanpa iklan, tanpa popup, tanpa basa-basi.
                        </p>
                    </div>

                    <div>
                        <h3 className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-primary">
                            Navigasi
                        </h3>
                        <ul className="mt-3 space-y-2 text-sm text-neutral-300">
                            <li>
                                <Link href="/" className="hover:text-white hover:underline">
                                    Beranda
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/recipes"
                                    className="hover:text-white hover:underline"
                                >
                                    Jelajah Resep
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/categories"
                                    className="hover:text-white hover:underline"
                                >
                                    Kategori Masakan
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/recipes/new"
                                    className="hover:text-white hover:underline"
                                >
                                    Tulis Resep Baru
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-primary">
                            Akun &amp; Komunitas
                        </h3>
                        <ul className="mt-3 space-y-2 text-sm text-neutral-300">
                            <li>
                                <Link
                                    href="/profile"
                                    className="hover:text-white hover:underline"
                                >
                                    Profil &amp; Favorit Saya
                                </Link>
                            </li>
                            <li>
                                <Link href="/login" className="hover:text-white hover:underline">
                                    Masuk
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/register"
                                    className="hover:text-white hover:underline"
                                >
                                    Daftar Akun
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-neutral-800 pt-6 text-xs text-neutral-400 sm:flex-row sm:items-center">
                    <p>&copy; {new Date().getFullYear()} Resepku. Masak hemat untuk anak kos.</p>
                    <p>Dibuat rapi, cepat, dan bebas gangguan.</p>
                </div>
            </div>
        </footer>
    );
}
