package handler

import (
	"strings"

	"email-service-api/internal/dto"
	"email-service-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type DenialEmailRequest struct {
	Profile       dto.JobProfileDTO `json:"profile"`
	CustomMessage string            `json:"custom_message"`
}

type DenialEmailHandler struct {
	service *service.DenialEmailService
}

func NewDenialEmailHandler(svc *service.DenialEmailService) *DenialEmailHandler {
	return &DenialEmailHandler{service: svc}
}

func (h *DenialEmailHandler) SendDenialEmail(c *fiber.Ctx) error {
	var req DenialEmailRequest

	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":  "Cannot parse JSON request body",
			"detail": err.Error(),
		})
	}

	if strings.TrimSpace(req.Profile.Email) == "" || strings.TrimSpace(req.Profile.Name) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Missing required profile fields (name and email are required)",
		})
	}

	if err := h.service.SendDenialEmail(req.Profile, req.CustomMessage); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Denial email sent successfully!",
	})
}
