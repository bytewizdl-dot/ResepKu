package shared

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

func execGooseUp(ctx context.Context, pool *pgxpool.Pool, migrationPath string) error {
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

// EnsureSchema checks whether the core schema and incremental migrations are initialized
// and applies any missing migrations idempotently.
func EnsureSchema(ctx context.Context, pool *pgxpool.Pool, migrationPath string) error {
	var usersExists bool
	if err := pool.QueryRow(ctx, `SELECT to_regclass('public.users') IS NOT NULL`).Scan(&usersExists); err != nil {
		return fmt.Errorf("cek skema database: %w", err)
	}
	if !usersExists {
		if err := execGooseUp(ctx, pool, migrationPath); err != nil {
			return err
		}
	}

	var isBlockedExists bool
	if err := pool.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM information_schema.columns
			WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'is_blocked'
		)
	`).Scan(&isBlockedExists); err != nil {
		return fmt.Errorf("cek kolom is_blocked: %w", err)
	}
	if !isBlockedExists {
		if err := execGooseUp(ctx, pool, filepath.Join(filepath.Dir(migrationPath), "002_moderation_and_review_upsert.sql")); err != nil {
			return err
		}
	}

	var notificationsExists bool
	if err := pool.QueryRow(ctx, `SELECT to_regclass('public.notifications') IS NOT NULL`).Scan(&notificationsExists); err != nil {
		return fmt.Errorf("cek tabel notifications: %w", err)
	}
	if !notificationsExists {
		if err := execGooseUp(ctx, pool, filepath.Join(filepath.Dir(migrationPath), "003_recipe_moderation_and_notifications.sql")); err != nil {
			return err
		}
	}

	var hasReportNotifTypes bool
	if err := pool.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM pg_constraint c
			JOIN pg_class t ON t.oid = c.conrelid
			JOIN pg_namespace n ON n.oid = t.relnamespace
			WHERE n.nspname = 'public'
			  AND t.relname = 'notifications'
			  AND c.conname = 'notifications_type_check'
			  AND pg_get_constraintdef(c.oid) LIKE '%review_reported%'
			  AND pg_get_constraintdef(c.oid) LIKE '%recipe_reported%'
		)
	`).Scan(&hasReportNotifTypes); err != nil {
		return fmt.Errorf("cek constraint tipe notifikasi: %w", err)
	}
	if !hasReportNotifTypes {
		if err := execGooseUp(ctx, pool, filepath.Join(filepath.Dir(migrationPath), "004_admin_report_notifications.sql")); err != nil {
			return err
		}
	}

	var hasRecipeReviewedNotifType bool
	if err := pool.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM pg_constraint c
			JOIN pg_class t ON t.oid = c.conrelid
			JOIN pg_namespace n ON n.oid = t.relnamespace
			WHERE n.nspname = 'public'
			  AND t.relname = 'notifications'
			  AND c.conname = 'notifications_type_check'
			  AND pg_get_constraintdef(c.oid) LIKE '%recipe_reviewed%'
		)
	`).Scan(&hasRecipeReviewedNotifType); err != nil {
		return fmt.Errorf("cek constraint tipe notifikasi ulasan: %w", err)
	}
	if !hasRecipeReviewedNotifType {
		if err := execGooseUp(ctx, pool, filepath.Join(filepath.Dir(migrationPath), "005_recipe_reviewed_notification.sql")); err != nil {
			return err
		}
	}

	var hasPendingReportUniqueIdx bool
	if err := pool.QueryRow(ctx, `
		SELECT to_regclass('public.uq_reports_pending_user_target') IS NOT NULL
	`).Scan(&hasPendingReportUniqueIdx); err != nil {
		return fmt.Errorf("cek index uq_reports_pending_user_target: %w", err)
	}
	if !hasPendingReportUniqueIdx {
		if err := execGooseUp(ctx, pool, filepath.Join(filepath.Dir(migrationPath), "006_prevent_duplicate_open_reports.sql")); err != nil {
			return err
		}
	}

	return nil
}
