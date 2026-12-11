package api

import (
	"context"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/resepku/backend/internal/concepts/auth"
)

const sessionCookieName = "resepku_session"

type ctxKey string

const userCtxKey ctxKey = "resepku_user"

func userFromContext(ctx context.Context) *auth.User {
	u, _ := ctx.Value(userCtxKey).(*auth.User)
	return u
}

func securityHeadersMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		next.ServeHTTP(w, r)
	})
}

// originCheckMiddleware enforces CSRF protection on mutating requests (C7).
// Requests without an Origin header (e.g. non-browser API clients, httptest) are allowed;
// requests with a mismatched Origin header are rejected with 403 Forbidden.
func originCheckMiddleware(allowedOrigin string) func(http.Handler) http.Handler {
	allowed := strings.TrimRight(allowedOrigin, "/")
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			switch r.Method {
			case http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete:
				origin := strings.TrimRight(r.Header.Get("Origin"), "/")
				if origin != "" && origin != allowed {
					writeErrorMsg(w, http.StatusForbidden, "origin tidak diizinkan")
					return
				}
			}
			next.ServeHTTP(w, r)
		})
	}
}

func maxBodyMiddleware(maxBytes int64) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Body != nil {
				r.Body = http.MaxBytesReader(w, r.Body, maxBytes)
			}
			next.ServeHTTP(w, r)
		})
	}
}

func sessionMiddleware(authSvc *auth.Service, isProd bool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			cookie, err := r.Cookie(sessionCookieName)
			if err == nil && cookie.Value != "" {
				if u, err := authSvc.ValidateSession(r.Context(), cookie.Value); err == nil {
					ctx := context.WithValue(r.Context(), userCtxKey, &u)
					r = r.WithContext(ctx)
				} else {
					clearSessionCookie(w, isProd)
				}
			}
			next.ServeHTTP(w, r)
		})
	}
}

// ipRateLimiter is a lightweight in-memory per-IP rate limiter for sensitive endpoints.
type ipRateLimiter struct {
	mu      sync.Mutex
	buckets map[string][]time.Time
	limit   int
	window  time.Duration
}

func newIPRateLimiter(limit int, window time.Duration) *ipRateLimiter {
	return &ipRateLimiter{
		buckets: make(map[string][]time.Time),
		limit:   limit,
		window:  window,
	}
}

func (rl *ipRateLimiter) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ip, _, err := net.SplitHostPort(r.RemoteAddr)
		if err != nil {
			ip = r.RemoteAddr
		}
		now := time.Now()
		cutoff := now.Add(-rl.window)

		rl.mu.Lock()
		times := rl.buckets[ip]
		kept := times[:0]
		for _, t := range times {
			if t.After(cutoff) {
				kept = append(kept, t)
			}
		}
		if len(kept) >= rl.limit {
			rl.buckets[ip] = kept
			rl.mu.Unlock()
			writeErrorMsg(w, http.StatusTooManyRequests, "terlalu banyak permintaan, coba lagi nanti")
			return
		}
		rl.buckets[ip] = append(kept, now)
		rl.mu.Unlock()

		next.ServeHTTP(w, r)
	})
}

func setSessionCookie(w http.ResponseWriter, token string, isProd bool) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    token,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Path:     "/",
		Secure:   isProd,
		MaxAge:   7 * 24 * 60 * 60,
	})
}

func clearSessionCookie(w http.ResponseWriter, isProd bool) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    "",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Path:     "/",
		Secure:   isProd,
		MaxAge:   -1,
	})
}
