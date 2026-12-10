package handler

import (
	"cerm-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type AdminDashboardHandler struct {
	service service.AdminDashboardService
}

func NewAdminDashboardHandler(svc service.AdminDashboardService) *AdminDashboardHandler {
	return &AdminDashboardHandler{service: svc}
}

func (h *AdminDashboardHandler) GetWeeklyStatusSummary(c *fiber.Ctx) error {
	summary, err := h.service.GetCurrentWeekJobStatusSummary(c.UserContext())
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to load weekly job status summary",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"data": summary,
	})
}

func (h *AdminDashboardHandler) GetWeeklyTeamHours(c *fiber.Ctx) error {
	hours, err := h.service.GetCurrentWeekTeamHours(c.UserContext())
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to load weekly team hours",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"data": hours,
	})
}

func (h *AdminDashboardHandler) GetApprovedActiveProfilesCount(c *fiber.Ctx) error {
	count, err := h.service.GetApprovedActiveProfilesCount(c.UserContext())
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to load approved and active profiles count",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"data": count,
	})
}

func (h *AdminDashboardHandler) GetCurrentWeekNonDraftPayoutSum(c *fiber.Ctx) error {
	total, err := h.service.GetCurrentWeekNonDraftPayoutSum(c.UserContext())
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to load current week non-draft job payout sum",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"data": total,
	})
}
