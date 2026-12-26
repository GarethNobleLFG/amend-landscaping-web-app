package handler

import (
	"github.com/gofiber/fiber/v2"

	"cerm-api/internal/service"
)

type SupabaseHandler struct {
	service   service.SupabaseService
	batchSize int
	workers   int
	dryRun    bool
}

func NewSupabaseHandler(svc service.SupabaseService) *SupabaseHandler {
	return &SupabaseHandler{
		service:   svc,
		batchSize: 100,
		workers:   4,
		dryRun:    false,
	}
}

func (h *SupabaseHandler) DeleteExpiredCompletionImages(c *fiber.Ctx) error {
	deleted, errs, err := h.service.DeleteExpiredCompletionImages(
		c.UserContext(),
		h.batchSize,
		h.workers,
		h.dryRun,
	)
	if err != nil {
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{
			"error":   true,
			"message": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"deleted": deleted,
		"errors":  errs,
		"dry_run": h.dryRun,
	})
}
