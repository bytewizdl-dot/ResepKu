"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface RecipeImageProps {
    src?: string;
    alt: string;
    categoryName?: string;
    className?: string;
    aspectClass?: string;
}

function getPaletteForCategory(categoryName?: string) {
    const key = (categoryName ?? "").toLowerCase();
    if (key.includes("rice cooker")) {
        return { bg: "#FFF3CD", accent: "#FFC72C", plate: "#FFFFFF", label: "RICE COOKER" };
    }
    if (key.includes("tumis")) {
        return { bg: "#E9F5E8", accent: "#4E8D56", plate: "#FFFFFF", label: "TUMIS KILAT" };
    }
    if (key.includes("telur") || key.includes("tempe")) {
        return { bg: "#FEF0D8", accent: "#E08E26", plate: "#FFFFFF", label: "TELUR & TEMPE" };
    }
    if (key.includes("mie") || key.includes("nasi")) {
        return { bg: "#FCE8E6", accent: "#D9534F", plate: "#FFFFFF", label: "MIE & NASI" };
    }
    if (key.includes("kuah")) {
        return { bg: "#E6F2FA", accent: "#3B82B6", plate: "#FFFFFF", label: "KUAH HANGAT" };
    }
    return { bg: "#FFF7DF", accent: "#FFC72C", plate: "#FFFFFF", label: "MENU KOS" };
}

export function RecipeImage({
    src,
    alt,
    categoryName,
    className,
    aspectClass = "aspect-[4/3]",
}: RecipeImageProps) {
    const [hasError, setHasError] = useState(false);
    const palette = getPaletteForCategory(categoryName);

    const showFallback = !src || hasError;

    return (
        <div
            className={cn(
                "relative w-full overflow-hidden bg-muted",
                aspectClass,
                className
            )}
        >
            {showFallback ? (
                <svg
                    viewBox="0 0 400 300"
                    className="h-full w-full"
                    role="img"
                    aria-label={alt}
                >
                    <rect width="400" height="300" fill={palette.bg} />
                    {/* Subtle editorial grid */}
                    <path
                        d="M0 75H400M0 150H400M0 225H400M100 0V300M200 0V300M300 0V300"
                        stroke="#1B1B1B"
                        strokeOpacity="0.05"
                        strokeWidth="1"
                    />
                    {/* Plate shadow */}
                    <circle cx="204" cy="154" r="82" fill="#1B1B1B" fillOpacity="0.09" />
                    {/* Plate */}
                    <circle
                        cx="200"
                        cy="150"
                        r="82"
                        fill={palette.plate}
                        stroke="#1B1B1B"
                        strokeWidth="3"
                    />
                    <circle
                        cx="200"
                        cy="150"
                        r="62"
                        fill="none"
                        stroke="#1B1B1B"
                        strokeOpacity="0.14"
                        strokeWidth="2"
                        strokeDasharray="6 4"
                    />
                    {/* Food bowl / garnish illustration */}
                    <ellipse
                        cx="200"
                        cy="152"
                        rx="44"
                        ry="34"
                        fill={palette.accent}
                        fillOpacity="0.25"
                        stroke="#1B1B1B"
                        strokeWidth="2.5"
                    />
                    <circle cx="185" cy="146" r="10" fill={palette.accent} stroke="#1B1B1B" strokeWidth="2" />
                    <circle cx="212" cy="144" r="8" fill="#FFFFFF" stroke="#1B1B1B" strokeWidth="2" />
                    <path
                        d="M178 164c12 8 32 8 44 0"
                        stroke="#1B1B1B"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        fill="none"
                    />
                    {/* Steam lines */}
                    <path
                        d="M180 96c0-10 8-10 8-20M200 92c0-10 8-10 8-20M220 96c0-10 8-10 8-20"
                        stroke="#1B1B1B"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        fill="none"
                    />
                    {/* Fork & spoon */}
                    <path
                        d="M90 105v90M82 105v32c0 8 16 8 16 0v-32M90 137v58"
                        stroke="#1B1B1B"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        fill="none"
                    />
                    <ellipse
                        cx="310"
                        cy="122"
                        rx="10"
                        ry="16"
                        fill={palette.accent}
                        stroke="#1B1B1B"
                        strokeWidth="2.5"
                    />
                    <path
                        d="M310 138v57"
                        stroke="#1B1B1B"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                    />
                    {/* Category stamp */}
                    <rect
                        x="20"
                        y="246"
                        width="136"
                        height="30"
                        fill="#FFC72C"
                        stroke="#1B1B1B"
                        strokeWidth="2"
                    />
                    <text
                        x="88"
                        y="266"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="800"
                        fill="#1B1B1B"
                        fontFamily="sans-serif"
                        letterSpacing="1"
                    >
                        {palette.label}
                    </text>
                </svg>
            ) : (
                <img
                    src={src}
                    alt={alt}
                    loading="lazy"
                    onError={() => setHasError(true)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
            )}
        </div>
    );
}
