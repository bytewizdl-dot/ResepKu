package api

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"

	"github.com/resepku/backend/internal/concepts/moderation"
	"github.com/resepku/backend/internal/shared"
)

type reviewRequest struct {
	Rating  int    `json:"rating" validate:"required,min=1,max=5"`
	Comment string `json:"comment" validate:"required,min=3,max=1000"`
}

type reportRequest struct {
	TargetID   string `json:"target_id" validate:"required,uuid"`
	TargetType string `json:"target_type" validate:"required,oneof=recipe review"`
	Reason     string `json:"reason" validate:"required,min=5,max=1000"`
}

type resolveReportRequest struct {
	Action string `json:"action" validate:"required,oneof=dismiss hide"`
}

func (s *Server) handleListFavorites(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	favs, err := s.coord.ListFavorites(r.Context(), u)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, favs)
}

func (s *Server) handleToggleFavorite(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	recipeID, err := uuid.Parse(chi.URLParam(r, "recipeId"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	favorited, err := s.coord.ToggleFavorite(r.Context(), u, recipeID)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"favorited": favorited})
}

func (s *Server) handleRemoveFavorite(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	recipeID, err := uuid.Parse(chi.URLParam(r, "recipeId"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	if err := s.coord.RemoveFavorite(r.Context(), u, recipeID); err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"favorited": false})
}

func (s *Server) handleListReviews(w http.ResponseWriter, r *http.Request) {
	recipeID, err := uuid.Parse(chi.URLParam(r, "recipeId"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	revs, err := s.coord.ListReviews(r.Context(), recipeID)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, revs)
}

func (s *Server) handleAddReview(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	if u == nil {
		writeError(w, shared.ErrUnauthorized)
		return
	}
	recipeID, err := uuid.Parse(chi.URLParam(r, "recipeId"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	var req reviewRequest
	if err := decodeAndValidate(r, &req); err != nil {
		writeError(w, err)
		return
	}
	created, err := s.coord.AddReview(r.Context(), u, recipeID, req.Rating, req.Comment)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (s *Server) handleDeleteReview(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	reviewID, err := uuid.Parse(chi.URLParam(r, "reviewId"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	if err := s.coord.DeleteReview(r.Context(), u, reviewID); err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

func (s *Server) handleSubmitReport(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	if u == nil {
		writeError(w, shared.ErrUnauthorized)
		return
	}
	var req reportRequest
	if err := decodeAndValidate(r, &req); err != nil {
		writeError(w, err)
		return
	}
	targetID, err := uuid.Parse(req.TargetID)
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	rep, err := s.coord.SubmitReport(
		r.Context(),
		u,
		targetID,
		moderation.TargetType(req.TargetType),
		req.Reason,
	)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, rep)
}

func (s *Server) handleListReports(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	reps, err := s.coord.ListReports(r.Context(), u)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, reps)
}

func (s *Server) handleResolveReport(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	reportID, err := uuid.Parse(chi.URLParam(r, "reportId"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	var req resolveReportRequest
	if err := decodeAndValidate(r, &req); err != nil {
		writeError(w, err)
		return
	}
	rep, err := s.coord.ResolveReport(r.Context(), u, reportID, moderation.Action(req.Action))
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, rep)
}
