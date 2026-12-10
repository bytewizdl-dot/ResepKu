"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
    rating: number;
    reviewCount?: number;
    size?: "sm" | "md";
    interactive?: boolean;
    onChange?: (rating: number) => void;
    className?: string;
}

export function StarRating({
    rating,
    reviewCount,
    size = "sm",
    interactive = false,
    onChange,
    className,
}: StarRatingProps) {
    const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5";

    if (interactive) {
        return (
            <div className={cn("inline-flex items-center gap-1.5", className)}>
                <div
                    className="inline-flex items-center gap-0.5"
                    role="radiogroup"
                    aria-label={`Rating ${rating} dari 5`}
                >
                    {[1, 2, 3, 4, 5].map((star) => {
                        const filled = star <= Math.round(rating);
                        return (
                            <button
                                key={star}
                                type="button"
                                onClick={() => onChange?.(star)}
                                aria-label={`Beri ${star} bintang`}
                                className="p-0.5 transition-transform hover:scale-110 focus-visible:outline-none"
                            >
                                <Star
                                    className={cn(
                                        iconClass,
                                        filled
                                            ? "fill-primary text-foreground"
                                            : "fill-transparent text-muted-foreground"
                                    )}
                                />
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    const fillPercent = Math.max(0, Math.min(100, (rating / 5) * 100));

    return (
        <div
            className={cn("inline-flex items-center gap-1.5", className)}
            aria-label={`Rating ${rating > 0 ? rating.toFixed(1) : "Baru"} dari 5`}
        >
            <span className={cn("relative inline-block shrink-0", iconClass)}>
                <Star
                    className={cn(
                        iconClass,
                        "fill-muted text-muted-foreground/40"
                    )}
                />
                {fillPercent > 0 && (
                    <span
                        className="absolute inset-0 overflow-hidden"
                        style={{ width: `${fillPercent}%` }}
                    >
                        <Star
                            className={cn(
                                iconClass,
                                "fill-primary text-foreground"
                            )}
                        />
                    </span>
                )}
            </span>
            <span className="text-xs font-semibold text-foreground">
                {rating > 0 ? `(${rating.toFixed(1)})` : "(Baru)"}
                {typeof reviewCount === "number" && reviewCount > 0
                    ? ` · ${reviewCount} ulasan`
                    : ""}
            </span>
        </div>
    );
}
