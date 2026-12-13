package handler

import (
	"os"
	"strings"

	"email-service-api/internal/model"
	"email-service-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type AdminNotificationRequest struct {
	Appointment model.Appointment `json:"appointment"`
	AdminEmail  string            `json:"admin_email,omitempty"`
}

type AdminNotificationEmailHandler struct {
	service *service.AdminNotificationEmailService
}

func NewAdminNotificationEmailHandler(svc *service.AdminNotificationEmailService) *AdminNotificationEmailHandler {
	return &AdminNotificationEmailHandler{service: svc}
}

func (h *AdminNotificationEmailHandler) SendAdminNotificationEmail(c *fiber.Ctx) error {
	var req AdminNotificationRequest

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

	adminEmail := strings.TrimSpace(req.AdminEmail)
	if adminEmail == "" {
		adminEmail = strings.TrimSpace(os.Getenv("ADMIN_EMAIL"))
	}
	if adminEmail == "" {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Admin email not configured (ADMIN_EMAIL environment variable is missing)",
		})
	}

	if err := h.service.SendAdminNotificationEmail(req.Appointment, adminEmail); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Admin notification email sent successfully!",
	})
}
