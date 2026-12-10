package handler

import (
	"cerm-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type UserDashboardHandler struct {
	userDashboardSvc service.UserDashboardService
}

func NewUserDashboardHandler(userDashboardSvc service.UserDashboardService) *UserDashboardHandler {
	return &UserDashboardHandler{
		userDashboardSvc: userDashboardSvc,
	}
}

// GetWeeklyJobCounts handles GET /api/jobs/user/dashboard/weekly-counts
func (h *UserDashboardHandler) GetWeeklyJobCounts(c *fiber.Ctx) error {
	teamIDPtr, ok := c.Locals("teamID").(*int64)
	if !ok || teamIDPtr == nil || *teamIDPtr <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "user does not have an assigned team",
		})
	}

	summary, err := h.userDashboardSvc.GetWeeklyJobCounts(c.UserContext(), *teamIDPtr)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to load weekly job counts",
		})
	}

	return c.Status(fiber.StatusOK).JSON(summary)
}

// GetWeeklyHoursWorked handles GET /api/jobs/user/dashboard/weekly-hours-worked
func (h *UserDashboardHandler) GetWeeklyHoursWorked(c *fiber.Ctx) error {
	teamIDPtr, ok := c.Locals("teamID").(*int64)
	if !ok || teamIDPtr == nil || *teamIDPtr <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "user does not have an assigned team",
		})
	}

	hoursWorked, err := h.userDashboardSvc.GetWeeklyHoursWorked(c.UserContext(), *teamIDPtr)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to load weekly hours worked",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"team_id":      *teamIDPtr,
		"hours_worked": hoursWorked,
	})
}
