// ---------------------------------------------------------------------------
// Resepku — API contract types (shared with the backend at /api/v1)
// ---------------------------------------------------------------------------

/** Standard success envelope */
export interface ApiResponse<T> {
    data: T;
    meta?: PaginationMeta;
}

/** Standard error envelope */
export interface ApiErrorResponse {
    error: string;
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
}

export type Role = "visitor" | "member" | "admin";

export interface User {
    id: string;
    name: string;
    email: string;
    role: Role;
    is_blocked?: boolean;
}

export interface Category {
    id: string;
    name: string;
    description: string;
}

export interface Ingredient {
    id: string;
    qty: number;
    unit: string;
    name: string;
}

export interface Step {
    id: string;
    step_number: number;
    instruction: string;
}

export interface Recipe {
    id: string;
    author_id: string;
    author_name: string;
    category_id: string;
    category_name: string;
    title: string;
    description: string;
    servings: number;
    cook_time_minutes: number;
    image_url?: string;
    visibility_status: "pending" | "published" | "rejected" | "hidden";
    moderation_note?: string;
    created_at?: string;
    favorited_at?: string;
    avg_rating: number;
    review_count: number;
    ingredients: Ingredient[];
    steps: Step[];
}

export interface Review {
    id: string;
    recipe_id: string;
    user_id: string;
    user_name: string;
    rating: number;
    comment: string;
    created_at: string;
}

export interface Report {
    id: string;
    reporter_id: string;
    target_id: string;
    target_type: "recipe" | "review";
    reason: string;
    status: "pending" | "resolved_hidden" | "dismissed";
    created_at?: string;
    recipe_id?: string;
    recipe_title?: string;
    target_text?: string;
}

// ---------------------------------------------------------------------------
// Request payloads (client -> API)
// ---------------------------------------------------------------------------

export interface LoginPayload {
    email: string;
    password: string;
}

export interface RegisterPayload {
    name: string;
    email: string;
    password: string;
}

export interface AuthResult {
    user: User;
    token: string;
}

export interface RecipeQuery {
    q?: string;
    category?: string;
    max_time?: number;
    page?: number;
    limit?: number;
}

export interface RecipeInput {
    title: string;
    description: string;
    category_id: string;
    servings: number;
    cook_time_minutes: number;
    image_url?: string;
    ingredients: Omit<Ingredient, "id">[];
    steps: Omit<Step, "id">[];
}

export interface ReviewInput {
    rating: number;
    comment: string;
}

export interface ReportInput {
    target_id: string;
    target_type: Report["target_type"];
    reason: string;
}

export type CategoryInput = Omit<Category, "id">;

export type ReportAction = "dismiss" | "hide";

export interface ChangeEmailPayload {
    email: string;
    current_password: string;
}

export interface ChangePasswordPayload {
    current_password: string;
    new_password: string;
}

export interface AdminUpdateCredentialsPayload {
    email?: string;
    password?: string;
}

export type NotificationType =
    | "recipe_pending"
    | "recipe_approved"
    | "recipe_rejected"
    | "review_reported"
    | "recipe_reported"
    | "recipe_reviewed";

export interface NotificationItem {
    id: string;
    user_id: string;
    recipe_id?: string;
    type: NotificationType;
    title: string;
    message: string;
    is_read: boolean;
    created_at: string;
}

export interface NotificationsResponse {
    items: NotificationItem[];
    unread_count: number;
}
