package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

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
	"github.com/resepku/backend/internal/shared"
	"github.com/resepku/backend/internal/syncs"
	"github.com/resepku/backend/migrations"
)

func main() {
	shared.LoadEnvFile("../.env.local")
	shared.LoadEnvFile(".env.local")
	shared.LoadEnvFile(".env")

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL belum diset")
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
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
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		log.Fatalf("database tidak merespons ping: %v", err)
	}
	if err := shared.EnsureSchema(ctx, pool, migrations.FS); err != nil {
		log.Fatalf("gagal migrasi skema database: %v", err)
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

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           api.NewRouter(coord, frontendOrigin, isProd),
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		log.Printf("Resepku API berjalan di http://localhost:%s", port)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
	log.Println("Resepku API berhenti dengan rapi.")
}
