package api

import (
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"

	"github.com/resepku/backend/internal/syncs"
)

type Server struct {
	coord  *syncs.Coordinator
	isProd bool
}

func NewRouter(coord *syncs.Coordinator, frontendOrigin string, isProd bool) http.Handler {
	if frontendOrigin == "" {
		frontendOrigin = "http://localhost:3000"
	}

	s := &Server{
		coord:  coord,
		isProd: isProd,
	}

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(securityHeadersMiddleware)
	r.Use(maxBodyMiddleware(1 << 20)) // 1 MB
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{frontendOrigin},
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Content-Type"},
		AllowCredentials: true,
		MaxAge:           300,
	}))
	r.Use(originCheckMiddleware(frontendOrigin))
	r.Use(sessionMiddleware(coord.Auth, isProd))

	r.NotFound(func(w http.ResponseWriter, r *http.Request) {
		writeErrorMsg(w, http.StatusNotFound, "route tidak ditemukan: "+r.Method+" "+r.URL.Path)
	})

	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})

	limiter := newIPRateLimiter(60, time.Minute)

	r.Route("/api/v1", func(v1 chi.Router) {
		// Auth (6)
		v1.Group(func(authGroup chi.Router) {
			authGroup.Use(limiter.Middleware)
			authGroup.Post("/auth/register", s.handleRegister)
			authGroup.Post("/auth/login", s.handleLogin)
			authGroup.Post("/auth/logout", s.handleLogout)
			authGroup.Get("/auth/me", s.handleMe)
			authGroup.Patch("/auth/me/email", s.handleChangeMyEmail)
			authGroup.Patch("/auth/me/password", s.handleChangeMyPassword)
		})
		v1.Get("/admin/users", s.handleListUsers)
		v1.Patch("/admin/users/{id}/role", s.handleUpdateUserRole)
		v1.Patch("/admin/users/{id}/block", s.handleSetUserBlocked)
		v1.Patch("/admin/users/{id}/credentials", s.handleAdminUpdateUserCredentials)
		v1.Get("/admin/recipes", s.handleAdminListRecipes)
		v1.Get("/admin/recipes/pending", s.handleListPendingRecipes)
		v1.Patch("/admin/recipes/{id}/moderate", s.handleModerateRecipe)

		// Categories (4)
		v1.Get("/categories", s.handleListCategories)
		v1.Post("/categories", s.handleCreateCategory)
		v1.Put("/categories/{id}", s.handleUpdateCategory)
		v1.Delete("/categories/{id}", s.handleDeleteCategory)

		// Recipes (7)
		v1.Get("/recipes", s.handleSearchRecipes)
		v1.Get("/recipes/mine", s.handleListMyRecipes)
		v1.Get("/recipes/{id}", s.handleGetRecipe)
		v1.Post("/recipes", s.handleCreateRecipe)
		v1.Put("/recipes/{id}", s.handleUpdateRecipe)
		v1.Delete("/recipes/{id}", s.handleDeleteRecipe)
		v1.Patch("/recipes/{id}/visibility", s.handleSetRecipeVisibility)

		// Favorites (3)
		v1.Get("/favorites", s.handleListFavorites)
		v1.Post("/favorites/{recipeId}", s.handleToggleFavorite)
		v1.Delete("/favorites/{recipeId}", s.handleRemoveFavorite)

		// Reviews (3)
		v1.Get("/recipes/{recipeId}/reviews", s.handleListReviews)
		v1.Post("/recipes/{recipeId}/reviews", s.handleAddReview)
		v1.Delete("/reviews/{reviewId}", s.handleDeleteReview)

		// Moderation (3)
		v1.With(limiter.Middleware).Post("/reports", s.handleSubmitReport)
		v1.Get("/admin/reports", s.handleListReports)
		v1.Patch("/admin/reports/{reportId}", s.handleResolveReport)

		// Notifications (3)
		v1.Get("/notifications", s.handleListNotifications)
		v1.Patch("/notifications/read-all", s.handleMarkAllNotificationsRead)
		v1.Patch("/notifications/{id}/read", s.handleMarkNotificationRead)
	})

	return r
}
