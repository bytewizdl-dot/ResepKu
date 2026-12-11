package handler

import (
	"context"
	"log"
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
	once   sync.Once
	router http.Handler
)

func initRouter() {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL belum diset")
	}

	frontendOrigin := os.Getenv("FRONTEND_ORIGIN")
	if frontendOrigin == "" {
		frontendOrigin = "http://localhost:3000"
	}

	isProd := os.Getenv("APP_ENV") == "production"

	ctx := context.Background()
	poolCfg, err := pgxpool.ParseConfig(dbURL)
	if err != nil {
		log.Fatalf("gagal parse config database: %v", err)
	}
	poolCfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	pool, err := pgxpool.NewWithConfig(ctx, poolCfg)
	if err != nil {
		log.Fatalf("gagal koneksi database: %v", err)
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

	router = api.NewRouter(coord, frontendOrigin, isProd)
}

func Handler(w http.ResponseWriter, r *http.Request) {
	once.Do(initRouter)
	if origPath := r.URL.Query().Get("__vercel_path"); origPath != "" {
		q := r.URL.Query()
		q.Del("__vercel_path")
		if origPath[0] != '/' {
			origPath = "/" + origPath
		}
		r.URL.Path = origPath
		r.URL.RawPath = ""
		r.URL.RawQuery = q.Encode()
		r.RequestURI = r.URL.RequestURI()
	}
	router.ServeHTTP(w, r)
}
