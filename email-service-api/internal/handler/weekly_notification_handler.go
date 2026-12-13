package handler

import (
	"strings"

	"email-service-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type WeeklyScheduleNotificationRequest struct {
	Emails []string `json:"emails"`
}

type ScheduleNotificationEmailHandler struct {
	service *service.ScheduleNotificationEmailService
}

func NewScheduleNotificationEmailHandler(svc *service.ScheduleNotificationEmailService) *ScheduleNotificationEmailHandler {
	return &ScheduleNotificationEmailHandler{service: svc}
}

func (h *ScheduleNotificationEmailHandler) SendWeeklyScheduleNotificationEmails(c *fiber.Ctx) error {
	var req WeeklyScheduleNotificationRequest

	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":  "Cannot parse JSON request body",
			"detail": err.Error(),
		})
	}

	var validEmails []string
	for _, email := range req.Emails {
		trimmed := strings.TrimSpace(email)
		if trimmed != "" {
			validEmails = append(validEmails, trimmed)
		}
	}

	if len(validEmails) == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "At least one valid email address is required",
		})
	}

	if err := h.service.SendWeeklyScheduleNotificationEmails(validEmails); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Weekly schedule notification emails sent successfully!",
	})
}
