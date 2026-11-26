import Link from "next/link";
import { Clock, Users } from "lucide-react";
import { RecipeImage } from "@/components/RecipeImage";
import { StarRating } from "@/components/StarRating";
import type { Recipe } from "@/types";

interface RecipeCardProps {
    recipe: Recipe;
}

export function RecipeCard({ recipe }: RecipeCardProps) {
    return (
        <article className="group flex flex-col border-2 border-foreground bg-white transition-transform hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_hsl(var(--ink))]">
            <Link
                href={`/recipes/${recipe.id}`}
                className="relative block overflow-hidden border-b-2 border-foreground"
            >
                <RecipeImage
                    src={recipe.image_url}
                    alt={recipe.title}
                    categoryName={recipe.category_name}
                />
                <span className="bb-subtag absolute left-3 top-3 border border-foreground">
                    {recipe.category_name}
                </span>
            </Link>

            <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                    <Link href={`/recipes/${recipe.id}`}>
                        <h3 className="font-display text-lg font-black uppercase leading-snug tracking-tight text-foreground group-hover:underline decoration-primary decoration-[3px] underline-offset-4">
                            {recipe.title}
                        </h3>
                    </Link>
                    <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                        {recipe.description}
                    </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs font-semibold text-foreground">
                    <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                            {recipe.cook_time_minutes} mnt
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-muted-foreground" />
                            {recipe.servings} porsi
                        </span>
                    </div>
                    <StarRating
                        rating={recipe.avg_rating}
                        reviewCount={recipe.review_count}
                    />
                </div>
            </div>
        </article>
    );
}
