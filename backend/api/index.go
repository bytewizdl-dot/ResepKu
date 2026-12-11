package handler

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"sync"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/resepku/backend/internal/api"
	"github.com/resepku/backend/internal/concepts/auth"
	"github.com/resepku/backend/internal/concepts/category"
	"github.com/resepku/backend/internal/concepts/favorite"
	"github.com/resepku/backend/internal/concepts/moderation"
	"github.com/resepku/backend/internal/concepts/notification"
	"github.com/resepku/backend/internal/concepts/recipe"
	"github.com/resepku/backend/internal/concepts/review"
	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/syncs"
)

var (
	initOnce   sync.Once
	appHandler http.Handler
	initErr    error
)

func initRouter() {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		initErr = fmt.Errorf("DATABASE_URL belum diset")
		return
	}

	frontendOrigin := os.Getenv("FRONTEND_ORIGIN")
	if frontendOrigin == "" {
		frontendOrigin = "http://localhost:3000"
	}
	isProd := os.Getenv("APP_ENV") == "production" || os.Getenv("VERCEL") == "1"

	ctx := context.Background()
	poolCfg, err := pgxpool.ParseConfig(dbURL)
	if err != nil {
		initErr = fmt.Errorf("gagal parse config database: %w", err)
		return
	}
	poolCfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	poolCfg.MaxConns = 4

	pool, err := pgxpool.NewWithConfig(ctx, poolCfg)
	if err != nil {
		initErr = fmt.Errorf("gagal koneksi database: %w", err)
		return
	}

	queries := db.New(pool)
	coord := syncs.NewCoordinator(
		auth.NewService(queries),
		category.NewService(queries),
		recipe.NewService(queries).WithPool(pool),
		favorite.NewService(queries),
		review.NewService(queries),
		moderation.NewService(queries),
		notification.NewService(queries),
	)

	appHandler = api.NewRouter(coord, frontendOrigin, isProd)
}

// Handler is the Vercel Go Serverless Function entrypoint.
func Handler(w http.ResponseWriter, r *http.Request) {
	initOnce.Do(initRouter)
	if initErr != nil {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.WriteHeader(http.StatusInternalServerError)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": initErr.Error()})
		return
	}
	appHandler.ServeHTTP(w, r)
}
