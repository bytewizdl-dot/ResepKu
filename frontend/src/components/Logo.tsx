import Link from "next/link";
import { Utensils } from "lucide-react";

interface LogoProps {
    inverted?: boolean;
    className?: string;
}

export function Logo({ inverted = false, className = "" }: LogoProps) {
    return (
        <Link
            href="/"
            className={`inline-flex items-center gap-2.5 group focus-visible:outline-none ${className}`}
            aria-label="Resepku Beranda"
        >
            <span className="inline-flex h-9 w-9 items-center justify-center border-2 border-foreground bg-primary text-foreground shadow-[2px_2px_0_0_hsl(var(--ink))] transition-transform group-hover:-translate-y-0.5">
                <Utensils className="h-4 w-4 stroke-[2.5]" />
            </span>
            <span className="flex flex-col leading-none">
                <span
                    className={`font-display text-xl font-black uppercase tracking-tight ${
                        inverted ? "text-white" : "text-foreground"
                    }`}
                >
                    RESEP<span className="text-primary">KU</span>
                </span>
                <span
                    className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${
                        inverted ? "text-neutral-400" : "text-muted-foreground"
                    }`}
                >
                    Dapur Anak Kos
                </span>
            </span>
        </Link>
    );
}
