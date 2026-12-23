package handler

import (
	"email-service-api/internal/dto"
	"email-service-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type ScheduleChangeEmailRequest struct {
	Profile dto.ScheduleChangeEmailDTO `json:"profile"`
}

type ScheduleChangeEmailHandler struct {
	service *service.ScheduleChangeEmailService
}

func NewScheduleChangeEmailHandler(svc *service.ScheduleChangeEmailService) *ScheduleChangeEmailHandler {
	return &ScheduleChangeEmailHandler{service: svc}
}

func (h *ScheduleChangeEmailHandler) SendJobCreatedEmail(c *fiber.Ctx) error {
	var req ScheduleChangeEmailRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":  "Cannot parse JSON request body",
			"detail": err.Error(),
		})
	}

	if err := h.service.SendJobCreatedEmail(req.Profile); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Job created email sent successfully!",
	})
}

func (h *ScheduleChangeEmailHandler) SendJobEditedEmail(c *fiber.Ctx) error {
	var req ScheduleChangeEmailRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":  "Cannot parse JSON request body",
			"detail": err.Error(),
		})
	}

	if err := h.service.SendJobEditedEmail(req.Profile); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Job edited email sent successfully!",
	})
}

func (h *ScheduleChangeEmailHandler) SendJobRemovedEmail(c *fiber.Ctx) error {
	var req ScheduleChangeEmailRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":  "Cannot parse JSON request body",
			"detail": err.Error(),
		})
	}

	if err := h.service.SendJobRemovedEmail(req.Profile); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Job removed email sent successfully!",
	})
}
