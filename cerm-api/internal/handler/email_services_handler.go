package handler

import (
	"cerm-api/internal/model"
	"cerm-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type EmailActionRequest struct {
	JobProfile    model.JobProfile `json:"job_profile"`
	CustomMessage string           `json:"custom_message"`
}

type EmailHandler struct {
	emailService service.EmailService
}

func NewEmailHandler(emailService service.EmailService) *EmailHandler {
	return &EmailHandler{
		emailService: emailService,
	}
}

func (h *EmailHandler) SendWeeklyScheduleNotification(c *fiber.Ctx) error {
	if err := h.emailService.SendWeeklyScheduleNotification(c.UserContext()); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "weekly schedule notification emails processed",
	})
}
