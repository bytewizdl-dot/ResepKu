import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    createRecipe,
    createReview,
    getNotifications,
    getPendingRecipes,
    moderateRecipe,
    setDemoRole,
} from "../api";
import { MOCK_CATEGORIES, MOCK_RECIPES } from "../mockData";

function createLocalStorageMock() {
    let store: Record<string, string> = {};
    return {
        getItem: (key: string) => (key in store ? store[key] : null),
        setItem: (key: string, value: string) => {
            store[key] = String(value);
        },
        removeItem: (key: string) => {
            delete store[key];
        },
        clear: () => {
            store = {};
        },
    };
}

describe("Mock fallback: review notification & single-click recipe moderation", () => {
    beforeEach(() => {
        const ls = createLocalStorageMock();
        const win = {
            localStorage: ls,
            location: { pathname: "/" },
        };
        vi.stubGlobal("window", win);
        vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("offline"))));
    });

    it("notifies recipe owner when another user submits a review", async () => {
        // user-member-2 (Siti Rahma) is the author of resep-pepes-ayam-kemangi
        // Current demo member user is user-member-1 (Raka Pratama)
        setDemoRole("member");
        await createReview("resep-pepes-ayam-kemangi", {
            rating: 5,
            comment: "Resepnya mantap dan gampang diikuti!",
        });

        const stored = JSON.parse(
            window.localStorage.getItem("resepku_mock_notifications") ?? "[]"
        ) as Array<{
            user_id: string;
            recipe_id?: string;
            type: string;
            message: string;
        }>;
        const ownerNotif = stored.find(
            (n) =>
                n.user_id === "user-member-2" &&
                n.recipe_id === "resep-pepes-ayam-kemangi" &&
                n.type === "recipe_reviewed"
        );
        expect(ownerNotif).toBeDefined();
        expect(ownerNotif?.message).toContain("Raka Pratama");
        expect(ownerNotif?.message).toContain("5/5");
    });

    it("deduplicates pending recipes and approves in a single action", async () => {
        setDemoRole("member");
        const input = {
            title: "Telur Balado Kosan",
            description: "Telur goreng balado pedas manis cepat saji.",
            category_id: MOCK_CATEGORIES[0].id,
            servings: 2,
            cook_time_minutes: 15,
            ingredients: [{ qty: 2, unit: "butir", name: "telur" }],
            steps: [{ step_number: 1, instruction: "Goreng telur dan tumis sambal." }],
        };

        const first = await createRecipe(input);
        const second = await createRecipe(input);
        expect(second.id).toBe(first.id);

        // Inject a legacy duplicate pending recipe into storage
        const recipes = JSON.parse(
            window.localStorage.getItem("resepku_mock_recipes") ?? "[]"
        ) as typeof MOCK_RECIPES;
        recipes.unshift({ ...first, id: "resep-legacy-dup" });
        window.localStorage.setItem("resepku_mock_recipes", JSON.stringify(recipes));

        setDemoRole("admin");
        const pendingBefore = await getPendingRecipes();
        expect(pendingBefore.filter((r) => r.title === input.title)).toHaveLength(1);

        await moderateRecipe(pendingBefore[0].id, "approve");

        const pendingAfter = await getPendingRecipes();
        expect(pendingAfter.filter((r) => r.title === input.title)).toHaveLength(0);

        const storedRecipes = JSON.parse(
            window.localStorage.getItem("resepku_mock_recipes") ?? "[]"
        ) as typeof MOCK_RECIPES;
        expect(storedRecipes.filter((r) => r.title === input.title)).toHaveLength(1);
        expect(storedRecipes.find((r) => r.title === input.title)?.visibility_status).toBe(
            "published"
        );

        // Owner notification is readable when switching back to member
        setDemoRole("member");
        const memberNotifs = await getNotifications();
        expect(
            memberNotifs.items.filter((n) => n.type === "recipe_approved")
        ).toHaveLength(1);
    });
});
