"use client";

import { useEffect, useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

interface RecipeImageProps {
    src?: string;
    alt: string;
    categoryName?: string;
    className?: string;
    imgClassName?: string;
    aspectClass?: string;
}

const FOOD_PHOTOS = {
    kangkung: "/images/tumis-kangkung.jpg",
    pepes: "/images/pepes-ayam.jpg",
    nasgor: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=80",
    tempe: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80",
    mie: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80",
    sup: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=900&q=80",
    telur: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=80",
    roti: "https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=900&q=80",
    ayam: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=80",
    sayur: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80",
};

function resolveFoodFallbackUrl(alt: string, categoryName?: string): string {
    const text = `${alt} ${categoryName ?? ""}`.toLowerCase();
    if (text.includes("kangkung")) return FOOD_PHOTOS.kangkung;
    if (text.includes("pepes")) return FOOD_PHOTOS.pepes;
    if (text.includes("nasi goreng") || text.includes("nasgor")) return FOOD_PHOTOS.nasgor;
    if (text.includes("tempe") || text.includes("tahu")) return FOOD_PHOTOS.tempe;
    if (text.includes("mie") || text.includes("indomie")) return FOOD_PHOTOS.mie;
    if (text.includes("sup") || text.includes("kuah") || text.includes("soto")) return FOOD_PHOTOS.sup;
    if (text.includes("roti") || text.includes("pisang") || text.includes("dessert") || text.includes("minuman")) {
        return FOOD_PHOTOS.roti;
    }
    if (text.includes("telur") || text.includes("dadar") || text.includes("sarapan")) return FOOD_PHOTOS.telur;
    if (text.includes("ayam") || text.includes("daging") || text.includes("rice cooker")) return FOOD_PHOTOS.ayam;
    if (text.includes("sayur") || text.includes("tumis")) return FOOD_PHOTOS.sayur;
    return FOOD_PHOTOS.nasgor;
}

function isPlaceholderSrc(src?: string): boolean {
    if (!src || !src.trim()) return true;
    const lower = src.toLowerCase();
    return lower.includes("placeholder") || lower.endsWith(".svg");
}

export function RecipeImage({
    src,
    alt,
    categoryName,
    className,
    imgClassName,
    aspectClass = "aspect-[4/3]",
}: RecipeImageProps) {
    const fallbackUrl = resolveFoodFallbackUrl(alt, categoryName);
    const initialSrc = isPlaceholderSrc(src) ? fallbackUrl : src!;

    const [currentSrc, setCurrentSrc] = useState(initialSrc);
    const [failedAll, setFailedAll] = useState(false);

    useEffect(() => {
        setCurrentSrc(isPlaceholderSrc(src) ? fallbackUrl : src!);
        setFailedAll(false);
    }, [src, fallbackUrl]);

    const handleError = () => {
        if (currentSrc !== fallbackUrl) {
            setCurrentSrc(fallbackUrl);
        } else {
            setFailedAll(true);
        }
    };

    return (
        <div
            className={cn(
                "relative w-full overflow-hidden bg-gradient-to-br from-amber-50 to-stone-100",
                aspectClass,
                className
            )}
        >
            {failedAll ? (
                <div
                    role="img"
                    aria-label={alt}
                    className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-amber-50 via-[#FAF8F5] to-amber-100/70 p-4 text-center"
                >
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/20 text-foreground">
                        <UtensilsCrossed className="h-6 w-6" />
                    </span>
                    <span className="line-clamp-1 font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        {categoryName || "Menu Resepku"}
                    </span>
                </div>
            ) : (
                <img
                    src={currentSrc}
                    alt={alt}
                    loading="lazy"
                    onError={handleError}
                    className={cn(
                        "h-full w-full object-cover object-center",
                        imgClassName
                    )}
                />
            )}
        </div>
    );
}
