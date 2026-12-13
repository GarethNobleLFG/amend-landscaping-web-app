package handler

import (
	"strings"

	"email-service-api/internal/model"
	"email-service-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type ConfirmationEmailRequest struct {
	Appointment model.Appointment `json:"appointment"`
}

type ConfirmationEmailHandler struct {
	service *service.ConfirmationEmailService
}

func NewConfirmationEmailHandler(svc *service.ConfirmationEmailService) *ConfirmationEmailHandler {
	return &ConfirmationEmailHandler{service: svc}
}

func (h *ConfirmationEmailHandler) SendConfirmationEmail(c *fiber.Ctx) error {
	var req ConfirmationEmailRequest

	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Cannot parse JSON request body",
		})
	}

	if strings.TrimSpace(req.Appointment.Email) == "" || strings.TrimSpace(req.Appointment.Name) == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Missing required appointment fields (name and email are required)",
		})
	}

	if err := h.service.SendConfirmationEmail(req.Appointment); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Confirmation email sent successfully!",
	})
}
