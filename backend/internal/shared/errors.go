package shared

import "errors"

var (
	ErrNotFound     = errors.New("data tidak ditemukan")
	ErrUnauthorized = errors.New("autentikasi diperlukan")
	ErrForbidden    = errors.New("akses ditolak")
	ErrConflict     = errors.New("data sudah terdaftar")
	ErrValidation   = errors.New("input tidak valid")
)
