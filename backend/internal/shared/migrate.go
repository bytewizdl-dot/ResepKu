package shared

import (
	"context"
	"fmt"
	"os"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

// EnsureSchema checks whether the core schema is initialized and applies the
// goose Up SQL from migrationPath if the users table does not yet exist.
func EnsureSchema(ctx context.Context, pool *pgxpool.Pool, migrationPath string) error {
	var exists bool
	if err := pool.QueryRow(ctx, `SELECT to_regclass('public.users') IS NOT NULL`).Scan(&exists); err != nil {
		return fmt.Errorf("cek skema database: %w", err)
	}
	if exists {
		return nil
	}

	raw, err := os.ReadFile(migrationPath)
	if err != nil {
		return fmt.Errorf("baca file migrasi %s: %w", migrationPath, err)
	}

	sqlText := string(raw)
	if upIdx := strings.Index(sqlText, "-- +goose Up"); upIdx >= 0 {
		sqlText = sqlText[upIdx+len("-- +goose Up"):]
	}
	if downIdx := strings.Index(sqlText, "-- +goose Down"); downIdx >= 0 {
		sqlText = sqlText[:downIdx]
	}
	sqlText = strings.ReplaceAll(sqlText, "-- +goose StatementBegin", "")
	sqlText = strings.ReplaceAll(sqlText, "-- +goose StatementEnd", "")
	sqlText = strings.TrimSpace(sqlText)
	if sqlText == "" {
		return fmt.Errorf("file migrasi %s kosong", migrationPath)
	}

	if _, err := pool.Exec(ctx, sqlText); err != nil {
		return fmt.Errorf("eksekusi migrasi %s: %w", migrationPath, err)
	}
	return nil
}
