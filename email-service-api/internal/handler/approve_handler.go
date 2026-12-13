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

type ApprovalEmailHandler struct {
	service *service.ApprovalEmailService
}

func NewApprovalEmailHandler(svc *service.ApprovalEmailService) *ApprovalEmailHandler {
	return &ApprovalEmailHandler{service: svc}
}

func (h *ApprovalEmailHandler) SendApprovalEmail(c *fiber.Ctx) error {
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

	if err := h.service.SendApprovalEmail(req.Profile, req.CustomMessage); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Approval email sent successfully!",
	})
}
