package handler

import (
	"database/sql"
	"errors"
	"strconv"

	"cerm-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type JobProfileHistoryHandler struct {
	service service.JobProfileHistoryService
}

func NewJobProfileHistoryHandler(svc service.JobProfileHistoryService) *JobProfileHistoryHandler {
	return &JobProfileHistoryHandler{service: svc}
}

// GET /api/job-profiles/:id/history
func (h *JobProfileHistoryHandler) GetHistoryByProfileID(c *fiber.Ctx) error {
	idStr := c.Params("id")

	profileID, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil || profileID <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Invalid job profile ID format",
		})
	}

	history, err := h.service.GetHistoryByProfileID(c.UserContext(), profileID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error": "Job profile not found",
			})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"profile_id": profileID,
		"history":    history,
	})
}
