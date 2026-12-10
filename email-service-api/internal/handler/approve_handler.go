package handler

import (
	"strings"

	"email-service-api/internal/dto"
	"email-service-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type ApprovalEmailRequest struct {
	Profile       dto.JobProfileDTO `json:"profile"`
	CustomMessage string            `json:"custom_message"`
}

func SendApprovalEmailHandler(c *fiber.Ctx) error {
	var req ApprovalEmailRequest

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

	approvalService := service.NewApprovalEmailService()

	err := approvalService.SendApprovalEmail(req.Profile, req.CustomMessage)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Approval email sent successfully!",
	})
}
