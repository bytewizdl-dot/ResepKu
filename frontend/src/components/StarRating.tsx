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

    return (
        <div className={cn("inline-flex items-center gap-1.5", className)}>
            <div
                className="inline-flex items-center gap-0.5"
                role={interactive ? "radiogroup" : undefined}
                aria-label={`Rating ${rating} dari 5`}
            >
                {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= Math.round(rating);
                    if (interactive) {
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
                    }
                    return (
                        <Star
                            key={star}
                            className={cn(
                                iconClass,
                                filled
                                    ? "fill-primary text-foreground"
                                    : "fill-muted text-muted-foreground/40"
                            )}
                        />
                    );
                })}
            </div>
            {!interactive && (
                <span className="text-xs font-semibold text-muted-foreground">
                    {rating > 0 ? rating.toFixed(1) : "Baru"}
                    {typeof reviewCount === "number" && reviewCount > 0
                        ? ` (${reviewCount})`
                        : ""}
                </span>
            )}
        </div>
    );
}
