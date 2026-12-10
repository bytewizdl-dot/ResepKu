import Link from "next/link";
import { Calendar, Clock, Users } from "lucide-react";
import { RecipeImage } from "@/components/RecipeImage";
import { StarRating } from "@/components/StarRating";
import type { Recipe } from "@/types";

interface RecipeCardProps {
    recipe: Recipe;
}

export function RecipeCard({ recipe }: RecipeCardProps) {
    return (
        <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
            <Link
                href={`/recipes/${recipe.id}`}
                className="relative block overflow-hidden border-b border-[#E7E2D8]"
            >
                <RecipeImage
                    src={recipe.image_url}
                    alt={recipe.title}
                    categoryName={recipe.category_name}
                    imgClassName="transition-transform duration-300 group-hover:scale-105"
                />
                <span className="bb-subtag absolute left-3 top-3 border border-[#E7E2D8]">
                    {recipe.category_name}
                </span>
            </Link>

            <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                    <Link href={`/recipes/${recipe.id}`}>
                        <h3 className="font-display text-lg font-extrabold leading-snug tracking-tight text-foreground transition-colors group-hover:text-amber-700">
                            {recipe.title}
                        </h3>
                    </Link>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {recipe.description}
                    </p>
                    {recipe.created_at && (
                        <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                            <Calendar className="h-3 w-3 text-amber-600" />
                            Dibuat{" "}
                            {new Date(recipe.created_at).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                            })}
                        </p>
                    )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E2D8]/80 pt-3.5 text-xs font-semibold text-muted-foreground">
                    <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-foreground/80">
                            <Clock className="h-3.5 w-3.5 text-amber-600" />
                            {recipe.cook_time_minutes} mnt
                        </span>
                        <span className="inline-flex items-center gap-1 text-foreground/80">
                            <Users className="h-3.5 w-3.5 text-amber-600" />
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
