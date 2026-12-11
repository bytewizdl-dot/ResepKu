import {
    MOCK_CATEGORIES,
    MOCK_FAVORITE_IDS,
    MOCK_RECIPES,
    MOCK_REPORTS,
    MOCK_REVIEWS,
    MOCK_USERS,
} from "@/lib/mockData";
import type {
    AdminUpdateCredentialsPayload,
    ApiResponse,
    AuthResult,
    Category,
    CategoryInput,
    ChangeEmailPayload,
    ChangePasswordPayload,
    LoginPayload,
    NotificationItem,
    NotificationsResponse,
    NotificationType,
    PaginationMeta,
    Recipe,
    RecipeInput,
    RecipeQuery,
    RegisterPayload,
    Report,
    ReportAction,
    ReportInput,
    Review,
    ReviewInput,
    Role,
    User,
} from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL
    ? `${process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "")}/api/v1`
    : "/api/v1";

const MOCK_DISABLED =
    process.env.NEXT_PUBLIC_DISABLE_MOCK === "true" ||
    process.env.NODE_ENV === "production";

// ---------------------------------------------------------------------------
// Demo-mode storage keys (used ONLY in local dev when backend is unreachable)
// ---------------------------------------------------------------------------
const STORAGE_KEYS = {
    demoRole: "resepku_demo_role",
    recipes: "resepku_mock_recipes",
    categories: "resepku_mock_categories",
    reviews: "resepku_mock_reviews",
    favorites: "resepku_mock_favorites",
    favoriteDates: "resepku_mock_favorite_dates",
    reports: "resepku_mock_reports",
    users: "resepku_mock_users",
    notifications: "resepku_mock_notifications",
} as const;

let backendOfflineDetected = false;

export function isBackendOffline(): boolean {
    return backendOfflineDetected;
}

function isBrowser(): boolean {
    return typeof window !== "undefined";
}

function readStore<T>(key: string, fallback: T): T {
    if (!isBrowser()) return structuredClone(fallback);
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return structuredClone(fallback);
        return JSON.parse(raw) as T;
    } catch {
        return structuredClone(fallback);
    }
}

function writeStore<T>(key: string, value: T): void {
    if (!isBrowser()) return;
    try {
        window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
        /* ignore quota errors */
    }
}

// ---------------------------------------------------------------------------
// Demo role (C7: NO session tokens in localStorage — only the demo role flag)
// ---------------------------------------------------------------------------

export function getDemoRole(): Role {
    if (!isBrowser() || MOCK_DISABLED) return "visitor";
    const stored = window.localStorage.getItem(STORAGE_KEYS.demoRole);
    if (stored === "member" || stored === "admin" || stored === "visitor") {
        return stored;
    }
    return "visitor";
}

export function setDemoRole(role: Role): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(STORAGE_KEYS.demoRole, role);
}

function makeMockNotifId(): string {
    return `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeRecipeField(value: string): string {
    return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function getMockRecipeContentKey(recipe: {
    author_id: string;
    category_id: string;
    title: string;
    description: string;
    servings: number;
    cook_time_minutes: number;
}): string {
    return [
        recipe.author_id,
        recipe.category_id,
        normalizeRecipeField(recipe.title),
        normalizeRecipeField(recipe.description),
        recipe.servings,
        recipe.cook_time_minutes,
    ].join("|");
}

function truncateNotifSnippet(text: string, maxLen = 120): string {
    const trimmed = text.trim();
    if (trimmed.length <= maxLen) return trimmed;
    return `${trimmed.slice(0, maxLen).trimEnd()}...`;
}

function appendMockAdminNotifications(params: {
    recipeId?: string;
    type: NotificationType;
    title: string;
    message: string;
}): void {
    const users = readStore<User[]>(STORAGE_KEYS.users, MOCK_USERS);
    const admins = users.filter((u) => u.role === "admin" && !u.is_blocked);
    if (admins.length === 0) return;
    const existing = readStore<NotificationItem[]>(STORAGE_KEYS.notifications, []);
    const now = new Date().toISOString();
    const created: NotificationItem[] = admins.map((admin) => ({
        id: makeMockNotifId(),
        user_id: admin.id,
        recipe_id: params.recipeId,
        type: params.type,
        title: params.title,
        message: params.message,
        is_read: false,
        created_at: now,
    }));
    writeStore(STORAGE_KEYS.notifications, [...created, ...existing]);
}

function getCurrentDemoUser(): User | null {
    const role = getDemoRole();
    if (role === "visitor") return null;
    const users = readStore<User[]>(STORAGE_KEYS.users, MOCK_USERS);
    if (role === "admin") {
        return users.find((u) => u.role === "admin") ?? MOCK_USERS[2];
    }
    return users.find((u) => u.role === "member") ?? MOCK_USERS[0];
}

// ---------------------------------------------------------------------------
// HTTP helpers — C3: credentials: "include" (HttpOnly cookie), NO Bearer token
// ---------------------------------------------------------------------------

export class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

function shouldAllowFallback(error: unknown): boolean {
    if (MOCK_DISABLED) return false;
    if (error instanceof ApiError) {
        return error.status === 502 || error.status === 503;
    }
    if (error instanceof TypeError) {
        return true;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
        return true;
    }
    return false;
}

async function requestJson<T>(
    path: string,
    options?: RequestInit,
    redirectOn401 = true
): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            ...(options?.headers as Record<string, string> | undefined),
        };

        const res = await fetch(`${API_BASE}${path}`, {
            ...options,
            headers,
            credentials: "include",
            signal: controller.signal,
        });

        const contentType = res.headers.get("content-type") ?? "";
        let payload: { error?: unknown } | null = null;
        if (contentType.includes("application/json")) {
            payload = (await res.json()) as { error?: unknown };
        }

        if (!res.ok) {
            const message =
                (payload && typeof payload.error === "string" && payload.error) ||
                `HTTP ${res.status}`;

            if (res.status === 401 && redirectOn401 && isBrowser()) {
                const currentPath = window.location.pathname;
                if (currentPath !== "/login" && currentPath !== "/register") {
                    window.location.assign(
                        `/login?redirect=${encodeURIComponent(currentPath)}`
                    );
                }
            }

            throw new ApiError(message, res.status);
        }

        if (!payload) {
            throw new Error(`Non-JSON response (${res.status})`);
        }

        backendOfflineDetected = false;
        return payload as T;
    } finally {
        clearTimeout(timer);
    }
}

async function withFallback<T>(
    fn: () => Promise<T>,
    mockFn: () => T | Promise<T>
): Promise<T> {
    try {
        return await fn();
    } catch (error) {
        if (shouldAllowFallback(error)) {
            backendOfflineDetected = true;
            return await mockFn();
        }
        throw error;
    }
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function fetchMe(): Promise<User | null> {
    return withFallback(
        async () => {
            try {
                const res = await requestJson<ApiResponse<User>>(
                    "/auth/me",
                    undefined,
                    false
                );
                return res.data;
            } catch (err) {
                if (err instanceof ApiError && err.status === 401) {
                    return null;
                }
                throw err;
            }
        },
        () => getCurrentDemoUser()
    );
}

export async function loginApi(payload: LoginPayload): Promise<AuthResult> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<AuthResult>>(
                "/auth/login",
                {
                    method: "POST",
                    body: JSON.stringify(payload),
                },
                false
            );
            return res.data;
        },
        () => {
            const users = readStore<User[]>(STORAGE_KEYS.users, MOCK_USERS);
            const found =
                users.find(
                    (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
                ) ??
                (payload.email.toLowerCase().includes("admin")
                    ? users.find((u) => u.role === "admin") ?? MOCK_USERS[2]
                    : users.find((u) => u.role === "member") ?? MOCK_USERS[0]);
            setDemoRole(found.role);
            return { user: found, token: "demo-offline" };
        }
    );
}

export async function registerApi(payload: RegisterPayload): Promise<AuthResult> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<AuthResult>>(
                "/auth/register",
                {
                    method: "POST",
                    body: JSON.stringify(payload),
                },
                false
            );
            return res.data;
        },
        () => {
            const users = readStore<User[]>(STORAGE_KEYS.users, MOCK_USERS);
            const newUser: User = {
                id: `user-${Date.now()}`,
                name: payload.name.trim() || "Anak Kos Baru",
                email: payload.email.trim(),
                role: "member",
            };
            writeStore(STORAGE_KEYS.users, [...users, newUser]);
            setDemoRole("member");
            return { user: newUser, token: "demo-offline" };
        }
    );
}

export async function logoutApi(): Promise<void> {
    try {
        await requestJson("/auth/logout", { method: "POST" }, false);
    } catch {
        // Offline or stateless logout
    } finally {
        setDemoRole("visitor");
    }
}

// ---------------------------------------------------------------------------
// Recipes
// ---------------------------------------------------------------------------

export async function getRecipes(
    query: RecipeQuery = {}
): Promise<{ data: Recipe[]; meta: PaginationMeta }> {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.category) params.set("category", query.category);
    if (query.max_time) params.set("max_time", String(query.max_time));
    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));
    const qs = params.toString();

    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Recipe[]>>(
                `/recipes${qs ? `?${qs}` : ""}`
            );
            return {
                data: res.data,
                meta: res.meta ?? {
                    page: query.page ?? 1,
                    limit: query.limit ?? 12,
                    total: res.data.length,
                },
            };
        },
        () => {
            const all = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES).filter(
                (r) => r.visibility_status === "published"
            );
            const qLower = query.q?.trim().toLowerCase() ?? "";
            const catFilter = query.category?.trim().toLowerCase() ?? "";

            const filtered = all.filter((r) => {
                if (qLower) {
                    const hay = `${r.title} ${r.description} ${r.category_name} ${r.ingredients
                        .map((i) => i.name)
                        .join(" ")}`.toLowerCase();
                    if (!hay.includes(qLower)) return false;
                }
                if (catFilter && catFilter !== "all") {
                    const matchesId = r.category_id.toLowerCase() === catFilter;
                    const matchesName = r.category_name.toLowerCase() === catFilter;
                    if (!matchesId && !matchesName) return false;
                }
                if (query.max_time && r.cook_time_minutes > query.max_time) {
                    return false;
                }
                return true;
            });

            const page = Math.max(1, query.page ?? 1);
            const limit = Math.max(1, query.limit ?? 6);
            const start = (page - 1) * limit;
            return {
                data: filtered.slice(start, start + limit),
                meta: { page, limit, total: filtered.length },
            };
        }
    );
}

export async function getRecipeById(id: string): Promise<Recipe | null> {
    return withFallback(
        async () => {
            try {
                const res = await requestJson<ApiResponse<Recipe>>(`/recipes/${id}`);
                return res.data;
            } catch (err) {
                if (err instanceof ApiError && err.status === 404) {
                    return null;
                }
                throw err;
            }
        },
        () => {
            const all = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            return all.find((r) => r.id === id) ?? null;
        }
    );
}

export async function createRecipe(input: RecipeInput): Promise<Recipe> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Recipe>>("/recipes", {
                method: "POST",
                body: JSON.stringify(input),
            });
            return res.data;
        },
        () => {
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            const categories = readStore<Category[]>(STORAGE_KEYS.categories, MOCK_CATEGORIES);
            const currentUser = getCurrentDemoUser() ?? MOCK_USERS[0];
            const initialStatus = currentUser.role === "admin" ? "published" : "pending";
            const candidateKey = getMockRecipeContentKey({
                author_id: currentUser.id,
                category_id: input.category_id,
                title: input.title,
                description: input.description,
                servings: input.servings,
                cook_time_minutes: input.cook_time_minutes,
            });
            if (initialStatus === "pending") {
                const existingPending = recipes.find(
                    (r) =>
                        r.visibility_status === "pending" &&
                        getMockRecipeContentKey(r) === candidateKey
                );
                if (existingPending) {
                    return existingPending;
                }
            }
            const cat = categories.find((c) => c.id === input.category_id);
            const id = `resep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            const newRecipe: Recipe = {
                id,
                author_id: currentUser.id,
                author_name: currentUser.name,
                category_id: input.category_id,
                category_name: cat?.name ?? "Lainnya",
                title: input.title,
                description: input.description,
                servings: input.servings,
                cook_time_minutes: input.cook_time_minutes,
                image_url: input.image_url?.trim() || undefined,
                visibility_status: initialStatus,
                created_at: new Date().toISOString(),
                avg_rating: 0,
                review_count: 0,
                ingredients: input.ingredients.map((ing, idx) => ({ ...ing, id: `ing-${id}-${idx}` })),
                steps: input.steps.map((st, idx) => ({ ...st, step_number: idx + 1, id: `step-${id}-${idx}` })),
            };
            writeStore(STORAGE_KEYS.recipes, [newRecipe, ...recipes]);
            if (newRecipe.visibility_status === "pending") {
                const notifs = readStore<NotificationItem[]>(STORAGE_KEYS.notifications, []);
                const pendingNotif: NotificationItem = {
                    id: makeMockNotifId(),
                    user_id: currentUser.id,
                    recipe_id: newRecipe.id,
                    type: "recipe_pending",
                    title: "Resep Menunggu Verifikasi",
                    message: `Resep "${newRecipe.title}" sedang dalam moderasi oleh admin.`,
                    is_read: false,
                    created_at: new Date().toISOString(),
                };
                writeStore(STORAGE_KEYS.notifications, [pendingNotif, ...notifs]);
                appendMockAdminNotifications({
                    recipeId: newRecipe.id,
                    type: "recipe_pending",
                    title: "Pengajuan Resep Baru",
                    message: `${currentUser.name} mengajukan resep "${newRecipe.title}" untuk diverifikasi.`,
                });
            }
            return newRecipe;
        }
    );
}

export async function updateRecipe(id: string, input: RecipeInput): Promise<Recipe> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Recipe>>(`/recipes/${id}`, {
                method: "PUT",
                body: JSON.stringify(input),
            });
            return res.data;
        },
        () => {
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            const categories = readStore<Category[]>(STORAGE_KEYS.categories, MOCK_CATEGORIES);
            const currentUser = getCurrentDemoUser();
            const cat = categories.find((c) => c.id === input.category_id);
            let updatedRecipe: Recipe | null = null;
            let wasRejectedResubmit = false;
            const next = recipes.map((r) => {
                if (r.id !== id) return r;
                const resubmit = currentUser?.role === "member" && r.visibility_status === "rejected";
                if (resubmit) {
                    wasRejectedResubmit = true;
                }
                updatedRecipe = {
                    ...r,
                    title: input.title,
                    description: input.description,
                    category_id: input.category_id,
                    category_name: cat?.name ?? r.category_name,
                    servings: input.servings,
                    cook_time_minutes: input.cook_time_minutes,
                    image_url: input.image_url?.trim() || undefined,
                    ...(resubmit ? { visibility_status: "pending" as const, moderation_note: "" } : {}),
                    ingredients: input.ingredients.map((ing, idx) => ({ ...ing, id: `ing-${id}-${idx}-${Date.now()}` })),
                    steps: input.steps.map((st, idx) => ({ ...st, step_number: idx + 1, id: `step-${id}-${idx}-${Date.now()}` })),
                };
                return updatedRecipe;
            });
            writeStore(STORAGE_KEYS.recipes, next);
            if (!updatedRecipe) throw new Error("Resep tidak ditemukan");
            const saved = updatedRecipe as Recipe;
            if (wasRejectedResubmit && currentUser) {
                const notifs = readStore<NotificationItem[]>(STORAGE_KEYS.notifications, []);
                const pendingNotif: NotificationItem = {
                    id: makeMockNotifId(),
                    user_id: saved.author_id,
                    recipe_id: saved.id,
                    type: "recipe_pending",
                    title: "Resep Diajukan Ulang",
                    message: `Resep "${saved.title}" sedang dalam moderasi ulang oleh admin.`,
                    is_read: false,
                    created_at: new Date().toISOString(),
                };
                writeStore(STORAGE_KEYS.notifications, [pendingNotif, ...notifs]);
                appendMockAdminNotifications({
                    recipeId: saved.id,
                    type: "recipe_pending",
                    title: "Pengajuan Ulang Resep",
                    message: `${currentUser.name} mengajukan ulang resep "${saved.title}" untuk diverifikasi.`,
                });
            }
            return saved;
        }
    );
}

export async function deleteRecipe(id: string): Promise<void> {
    return withFallback(
        async () => { await requestJson(`/recipes/${id}`, { method: "DELETE" }); },
        () => {
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            writeStore(STORAGE_KEYS.recipes, recipes.filter((r) => r.id !== id));
        }
    );
}

export async function getMyRecipes(userId?: string): Promise<Recipe[]> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Recipe[]>>("/recipes/mine");
            return res.data;
        },
        () => {
            const current = getCurrentDemoUser();
            const targetId = userId ?? current?.id;
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            if (!targetId) return [];
            return recipes.filter((r) => r.author_id === targetId);
        }
    );
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function getCategories(): Promise<Category[]> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Category[]>>("/categories");
            return res.data;
        },
        () => readStore<Category[]>(STORAGE_KEYS.categories, MOCK_CATEGORIES)
    );
}

export async function createCategory(input: CategoryInput): Promise<Category> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Category>>("/categories", { method: "POST", body: JSON.stringify(input) });
            return res.data;
        },
        () => {
            const categories = readStore<Category[]>(STORAGE_KEYS.categories, MOCK_CATEGORIES);
            const created: Category = { id: `cat-${Date.now()}`, name: input.name.trim(), description: input.description.trim() };
            writeStore(STORAGE_KEYS.categories, [...categories, created]);
            return created;
        }
    );
}

export async function updateCategory(id: string, input: CategoryInput): Promise<Category> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Category>>(`/categories/${id}`, { method: "PUT", body: JSON.stringify(input) });
            return res.data;
        },
        () => {
            const categories = readStore<Category[]>(STORAGE_KEYS.categories, MOCK_CATEGORIES);
            const updated: Category = { id, name: input.name.trim(), description: input.description.trim() };
            writeStore(STORAGE_KEYS.categories, categories.map((c) => (c.id === id ? updated : c)));
            return updated;
        }
    );
}

export async function deleteCategory(id: string): Promise<void> {
    return withFallback(
        async () => { await requestJson(`/categories/${id}`, { method: "DELETE" }); },
        () => {
            const categories = readStore<Category[]>(STORAGE_KEYS.categories, MOCK_CATEGORIES);
            writeStore(STORAGE_KEYS.categories, categories.filter((c) => c.id !== id));
        }
    );
}

// ---------------------------------------------------------------------------
// Favorites
// ---------------------------------------------------------------------------

export async function getFavorites(): Promise<Recipe[]> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Recipe[]>>("/favorites");
            return res.data;
        },
        () => {
            const favIds = readStore<string[]>(STORAGE_KEYS.favorites, MOCK_FAVORITE_IDS);
            const favDates = readStore<Record<string, string>>(STORAGE_KEYS.favoriteDates, {});
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            return recipes
                .filter((r) => favIds.includes(r.id) && r.visibility_status === "published")
                .map((r) => ({
                    ...r,
                    favorited_at: favDates[r.id] ?? r.created_at ?? new Date().toISOString(),
                }));
        }
    );
}

export async function getFavoriteIds(): Promise<string[]> {
    const favs = await getFavorites();
    return favs.map((r) => r.id);
}

export async function toggleFavorite(recipeId: string): Promise<boolean> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<{ favorited: boolean }>>(`/favorites/${recipeId}`, { method: "POST" });
            return res.data.favorited;
        },
        () => {
            const favIds = readStore<string[]>(STORAGE_KEYS.favorites, MOCK_FAVORITE_IDS);
            const favDates = readStore<Record<string, string>>(STORAGE_KEYS.favoriteDates, {});
            const exists = favIds.includes(recipeId);
            const next = exists ? favIds.filter((id) => id !== recipeId) : [...favIds, recipeId];
            if (exists) {
                delete favDates[recipeId];
            } else {
                favDates[recipeId] = new Date().toISOString();
            }
            writeStore(STORAGE_KEYS.favorites, next);
            writeStore(STORAGE_KEYS.favoriteDates, favDates);
            return !exists;
        }
    );
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export async function getReviews(recipeId: string): Promise<Review[]> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Review[]>>(`/recipes/${recipeId}/reviews`);
            return res.data;
        },
        () => {
            const reviews = readStore<Review[]>(STORAGE_KEYS.reviews, MOCK_REVIEWS);
            return reviews.filter((r) => r.recipe_id === recipeId);
        }
    );
}

export async function createReview(recipeId: string, input: ReviewInput): Promise<Review> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Review>>(`/recipes/${recipeId}/reviews`, { method: "POST", body: JSON.stringify(input) });
            return res.data;
        },
        () => {
            const reviews = readStore<Review[]>(STORAGE_KEYS.reviews, MOCK_REVIEWS);
            const current = getCurrentDemoUser() ?? MOCK_USERS[0];
            const existing = reviews.find((r) => r.recipe_id === recipeId && r.user_id === current.id);
            const saved: Review = {
                id: existing?.id ?? `rev-${Date.now()}`,
                recipe_id: recipeId,
                user_id: current.id,
                user_name: current.name,
                rating: input.rating,
                comment: input.comment.trim(),
                created_at: new Date().toISOString(),
            };
            const nextReviews = [saved, ...reviews.filter((r) => !(r.recipe_id === recipeId && r.user_id === current.id))];
            writeStore(STORAGE_KEYS.reviews, nextReviews);
            const recipeReviews = nextReviews.filter((r) => r.recipe_id === recipeId);
            const avg = recipeReviews.reduce((sum, r) => sum + r.rating, 0) / recipeReviews.length;
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            const targetRecipe = recipes.find((r) => r.id === recipeId);
            writeStore(STORAGE_KEYS.recipes, recipes.map((r) =>
                r.id === recipeId ? { ...r, avg_rating: Number(avg.toFixed(1)), review_count: recipeReviews.length } : r
            ));
            if (targetRecipe && targetRecipe.author_id !== current.id) {
                const notifs = readStore<NotificationItem[]>(STORAGE_KEYS.notifications, []);
                const reviewNotif: NotificationItem = {
                    id: makeMockNotifId(),
                    user_id: targetRecipe.author_id,
                    recipe_id: targetRecipe.id,
                    type: "recipe_reviewed",
                    title: "Ulasan Baru pada Resepmu",
                    message: `${current.name} memberi rating ${saved.rating}/5 pada resep "${targetRecipe.title}": ${truncateNotifSnippet(saved.comment)}`,
                    is_read: false,
                    created_at: saved.created_at,
                };
                writeStore(STORAGE_KEYS.notifications, [reviewNotif, ...notifs]);
            }
            return saved;
        }
    );
}

export async function deleteReview(reviewId: string, recipeId?: string): Promise<void> {
    return withFallback(
        async () => { await requestJson(`/reviews/${reviewId}`, { method: "DELETE" }); },
        () => {
            const reviews = readStore<Review[]>(STORAGE_KEYS.reviews, MOCK_REVIEWS);
            const target = reviews.find((r) => r.id === reviewId);
            const targetRecipeId = recipeId ?? target?.recipe_id;
            const nextReviews = reviews.filter((r) => r.id !== reviewId);
            writeStore(STORAGE_KEYS.reviews, nextReviews);
            if (targetRecipeId) {
                const recipeReviews = nextReviews.filter((r) => r.recipe_id === targetRecipeId);
                const avg = recipeReviews.length > 0
                    ? Number((recipeReviews.reduce((sum, r) => sum + r.rating, 0) / recipeReviews.length).toFixed(1))
                    : 0;
                const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
                writeStore(STORAGE_KEYS.recipes, recipes.map((r) =>
                    r.id === targetRecipeId ? { ...r, avg_rating: avg, review_count: recipeReviews.length } : r
                ));
            }
        }
    );
}

// ---------------------------------------------------------------------------
// Reports & Admin Moderation
// ---------------------------------------------------------------------------

export async function createReport(input: ReportInput): Promise<Report> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Report>>("/reports", { method: "POST", body: JSON.stringify(input) });
            return res.data;
        },
        () => {
            const reports = readStore<Report[]>(STORAGE_KEYS.reports, MOCK_REPORTS);
            const current = getCurrentDemoUser() ?? MOCK_USERS[0];
            const created: Report = {
                id: `rep-${Date.now()}`,
                reporter_id: current.id,
                target_id: input.target_id,
                target_type: input.target_type,
                reason: input.reason.trim(),
                status: "pending",
            };
            writeStore(STORAGE_KEYS.reports, [created, ...reports]);
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            if (input.target_type === "review") {
                const reviews = readStore<Review[]>(STORAGE_KEYS.reviews, MOCK_REVIEWS);
                const rv = reviews.find((v) => v.id === input.target_id);
                const rec = rv ? recipes.find((r) => r.id === rv.recipe_id) : undefined;
                const targetLabel = rec ? `ulasan pada resep "${rec.title}"` : "sebuah ulasan";
                appendMockAdminNotifications({
                    recipeId: rv?.recipe_id,
                    type: "review_reported",
                    title: "Laporan Ulasan Baru",
                    message: `${current.name} melaporkan ${targetLabel}: ${created.reason}`,
                });
            } else {
                const rec = recipes.find((r) => r.id === input.target_id);
                const targetLabel = rec ? `resep "${rec.title}"` : "sebuah resep";
                appendMockAdminNotifications({
                    recipeId: input.target_id,
                    type: "recipe_reported",
                    title: "Laporan Resep Baru",
                    message: `${current.name} melaporkan ${targetLabel}: ${created.reason}`,
                });
            }
            return created;
        }
    );
}

export async function getReports(): Promise<Report[]> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Report[]>>("/admin/reports");
            return res.data;
        },
        () => {
            const reports = readStore<Report[]>(STORAGE_KEYS.reports, MOCK_REPORTS);
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            const reviews = readStore<Review[]>(STORAGE_KEYS.reviews, MOCK_REVIEWS);
            return reports.map((rep) => {
                if (rep.target_type === "recipe") {
                    const rec = recipes.find((r) => r.id === rep.target_id);
                    return {
                        ...rep,
                        recipe_id: rec?.id ?? rep.target_id,
                        recipe_title: rec?.title,
                        target_text: rec?.description,
                    };
                }
                const rv = reviews.find((v) => v.id === rep.target_id);
                const rec = rv ? recipes.find((r) => r.id === rv.recipe_id) : undefined;
                return {
                    ...rep,
                    recipe_id: rv?.recipe_id,
                    recipe_title: rec?.title,
                    target_text: rv?.comment,
                };
            });
        }
    );
}

export async function resolveReport(reportId: string, action: ReportAction): Promise<Report> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Report>>(`/admin/reports/${reportId}`, { method: "PATCH", body: JSON.stringify({ action }) });
            return res.data;
        },
        () => {
            const reports = readStore<Report[]>(STORAGE_KEYS.reports, MOCK_REPORTS);
            let updated: Report | null = null;
            const nextStatus: Report["status"] = action === "hide" ? "resolved_hidden" : "dismissed";
            const nextReports = reports.map((rep) => {
                if (rep.id !== reportId) return rep;
                updated = { ...rep, status: nextStatus };
                return updated;
            });
            writeStore(STORAGE_KEYS.reports, nextReports);
            if (updated && action === "hide") {
                const target = updated as Report;
                if (target.target_type === "recipe") {
                    const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
                    writeStore(STORAGE_KEYS.recipes, recipes.map((r) => r.id === target.target_id ? { ...r, visibility_status: "hidden" as const } : r));
                } else if (target.target_type === "review") {
                    const reviews = readStore<Review[]>(STORAGE_KEYS.reviews, MOCK_REVIEWS);
                    writeStore(STORAGE_KEYS.reviews, reviews.filter((rv) => rv.id !== target.target_id));
                }
            }
            if (!updated) throw new Error("Laporan tidak ditemukan");
            return updated;
        }
    );
}

// ---------------------------------------------------------------------------
// Admin Users
// ---------------------------------------------------------------------------

export async function getUsers(): Promise<User[]> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<User[]>>("/admin/users");
            return res.data;
        },
        () => readStore<User[]>(STORAGE_KEYS.users, MOCK_USERS)
    );
}

export async function updateUserRole(userId: string, role: Role): Promise<User> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<User>>(`/admin/users/${userId}/role`, { method: "PATCH", body: JSON.stringify({ role }) });
            return res.data;
        },
        () => {
            const users = readStore<User[]>(STORAGE_KEYS.users, MOCK_USERS);
            let updated: User | null = null;
            const next = users.map((u) => {
                if (u.id !== userId) return u;
                updated = { ...u, role };
                return updated;
            });
            writeStore(STORAGE_KEYS.users, next);
            if (!updated) throw new Error("Pengguna tidak ditemukan");
            return updated;
        }
    );
}

export async function setUserBlocked(userId: string, blocked: boolean): Promise<User> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<User>>(`/admin/users/${userId}/block`, { method: "PATCH", body: JSON.stringify({ blocked }) });
            return res.data;
        },
        () => {
            const users = readStore<User[]>(STORAGE_KEYS.users, MOCK_USERS);
            let updated: User | null = null;
            const next = users.map((u) => {
                if (u.id !== userId) return u;
                updated = { ...u, is_blocked: blocked };
                return updated;
            });
            writeStore(STORAGE_KEYS.users, next);
            if (!updated) throw new Error("Pengguna tidak ditemukan");
            return updated;
        }
    );
}

export async function changeMyEmail(payload: ChangeEmailPayload): Promise<User> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<User>>(
                "/auth/me/email",
                { method: "PATCH", body: JSON.stringify(payload) },
                false
            );
            return res.data;
        },
        () => {
            const current = getCurrentDemoUser();
            if (!current) throw new ApiError("Silakan masuk terlebih dahulu.", 401);
            const cleanEmail = payload.email.trim().toLowerCase();
            const users = readStore<User[]>(STORAGE_KEYS.users, MOCK_USERS);
            if (users.some((u) => u.id !== current.id && u.email.toLowerCase() === cleanEmail)) {
                throw new ApiError("Email sudah digunakan akun lain.", 409);
            }
            const updated: User = { ...current, email: cleanEmail };
            writeStore(
                STORAGE_KEYS.users,
                users.map((u) => (u.id === current.id ? updated : u))
            );
            return updated;
        }
    );
}

export async function changeMyPassword(payload: ChangePasswordPayload): Promise<void> {
    return withFallback(
        async () => {
            await requestJson<{ data: { ok: boolean } }>(
                "/auth/me/password",
                { method: "PATCH", body: JSON.stringify(payload) },
                false
            );
        },
        () => {
            const current = getCurrentDemoUser();
            if (!current) throw new ApiError("Silakan masuk terlebih dahulu.", 401);
        }
    );
}

export async function adminUpdateUserCredentials(
    userId: string,
    payload: AdminUpdateCredentialsPayload
): Promise<User> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<User>>(
                `/admin/users/${userId}/credentials`,
                { method: "PATCH", body: JSON.stringify(payload) }
            );
            return res.data;
        },
        () => {
            const users = readStore<User[]>(STORAGE_KEYS.users, MOCK_USERS);
            const target = users.find((u) => u.id === userId);
            if (!target) throw new ApiError("Pengguna tidak ditemukan.", 404);
            const cleanEmail = payload.email?.trim().toLowerCase();
            if (cleanEmail && users.some((u) => u.id !== userId && u.email.toLowerCase() === cleanEmail)) {
                throw new ApiError("Email sudah digunakan akun lain.", 409);
            }
            const updated: User = {
                ...target,
                ...(cleanEmail ? { email: cleanEmail } : {}),
            };
            writeStore(
                STORAGE_KEYS.users,
                users.map((u) => (u.id === userId ? updated : u))
            );
            return updated;
        }
    );
}

export async function getAdminRecipes(query: RecipeQuery = {}): Promise<{ items: Recipe[]; meta: PaginationMeta }> {
    return withFallback(
        async () => {
            const params = new URLSearchParams();
            if (query.q) params.set("q", query.q);
            if (query.page) params.set("page", String(query.page));
            if (query.limit) params.set("limit", String(query.limit));
            const res = await requestJson<ApiResponse<Recipe[]>>(`/admin/recipes?${params.toString()}`);
            return {
                items: res.data,
                meta: res.meta ?? { page: 1, limit: res.data.length, total: res.data.length },
            };
        },
        () => {
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            const q = query.q?.trim().toLowerCase() ?? "";
            const filtered = q
                ? recipes.filter((r) =>
                    r.title.toLowerCase().includes(q) ||
                    r.description.toLowerCase().includes(q) ||
                    r.author_name.toLowerCase().includes(q)
                )
                : recipes;
            const page = query.page ?? 1;
            const limit = query.limit ?? 20;
            const start = (page - 1) * limit;
            return {
                items: filtered.slice(start, start + limit),
                meta: { page, limit, total: filtered.length },
            };
        }
    );
}

// ---------------------------------------------------------------------------
// Recipe Moderation (Admin) & Notifications (Member/Admin)
// ---------------------------------------------------------------------------

export async function getPendingRecipes(): Promise<Recipe[]> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Recipe[]>>("/admin/recipes/pending");
            return res.data ?? [];
        },
        () => {
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            const seen = new Set<string>();
            return recipes.filter((r) => {
                if (r.visibility_status !== "pending") return false;
                const key = getMockRecipeContentKey(r);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });
        }
    );
}

export async function moderateRecipe(
    recipeId: string,
    decision: "approve" | "reject",
    note?: string
): Promise<Recipe> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<Recipe>>(
                `/admin/recipes/${recipeId}/moderate`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ decision, note: note?.trim() ?? "" }),
                }
            );
            return res.data;
        },
        () => {
            const recipes = readStore<Recipe[]>(STORAGE_KEYS.recipes, MOCK_RECIPES);
            const currentTarget = recipes.find((r) => r.id === recipeId);
            if (!currentTarget) throw new ApiError("Resep tidak ditemukan.", 404);
            const nextStatus = decision === "approve" ? "published" : "rejected";
            const cleanNote = note?.trim() || (decision === "reject" ? "Resep belum memenuhi pedoman komunitas." : "");
            if (
                currentTarget.visibility_status === nextStatus &&
                (nextStatus === "published" || (currentTarget.moderation_note ?? "") === cleanNote)
            ) {
                return currentTarget;
            }
            const targetKey = getMockRecipeContentKey(currentTarget);
            let updated: Recipe | null = null;
            const nextRecipes = recipes
                .filter(
                    (r) =>
                        r.id === recipeId ||
                        !(r.visibility_status === "pending" && getMockRecipeContentKey(r) === targetKey)
                )
                .map((r) => {
                    if (r.id !== recipeId) return r;
                    updated = { ...r, visibility_status: nextStatus, moderation_note: cleanNote };
                    return updated;
                });
            writeStore(STORAGE_KEYS.recipes, nextRecipes);
            if (!updated) throw new ApiError("Resep tidak ditemukan.", 404);
            const target = updated as Recipe;
            const notifs = readStore<NotificationItem[]>(STORAGE_KEYS.notifications, []);
            const notif: NotificationItem = {
                id: makeMockNotifId(),
                user_id: target.author_id,
                recipe_id: target.id,
                type: decision === "approve" ? "recipe_approved" : "recipe_rejected",
                title: decision === "approve" ? "Resep Disetujui" : "Resep Ditolak",
                message:
                    decision === "approve"
                        ? `Selamat! Resep "${target.title}" telah disetujui dan dipublikasikan oleh admin.`
                        : `Resep "${target.title}" ditolak oleh admin. Alasan: ${cleanNote}`,
                is_read: false,
                created_at: new Date().toISOString(),
            };
            writeStore(STORAGE_KEYS.notifications, [notif, ...notifs]);
            return target;
        }
    );
}

export async function getNotifications(): Promise<NotificationsResponse> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<NotificationsResponse>>(
                "/notifications",
                undefined,
                false
            );
            return {
                items: res.data.items ?? [],
                unread_count: res.data.unread_count ?? 0,
            };
        },
        () => {
            const current = getCurrentDemoUser();
            if (!current) return { items: [], unread_count: 0 };
            const all = readStore<NotificationItem[]>(STORAGE_KEYS.notifications, []);
            const items = all.filter((n) => n.user_id === current.id);
            const unread_count = items.filter((n) => !n.is_read).length;
            return { items, unread_count };
        }
    );
}

export async function markNotificationRead(notifId: string): Promise<NotificationItem> {
    return withFallback(
        async () => {
            const res = await requestJson<ApiResponse<NotificationItem>>(
                `/notifications/${notifId}/read`,
                { method: "PATCH" }
            );
            return res.data;
        },
        () => {
            const all = readStore<NotificationItem[]>(STORAGE_KEYS.notifications, []);
            let updated: NotificationItem | null = null;
            const next = all.map((n) => {
                if (n.id !== notifId) return n;
                updated = { ...n, is_read: true };
                return updated;
            });
            writeStore(STORAGE_KEYS.notifications, next);
            if (!updated) throw new ApiError("Notifikasi tidak ditemukan.", 404);
            return updated;
        }
    );
}

export async function markAllNotificationsRead(): Promise<void> {
    return withFallback(
        async () => {
            await requestJson<{ data: { ok: boolean } }>("/notifications/read-all", {
                method: "PATCH",
            });
        },
        () => {
            const current = getCurrentDemoUser();
            if (!current) return;
            const all = readStore<NotificationItem[]>(STORAGE_KEYS.notifications, []);
            writeStore(
                STORAGE_KEYS.notifications,
                all.map((n) => (n.user_id === current.id ? { ...n, is_read: true } : n))
            );
        }
    );
}
