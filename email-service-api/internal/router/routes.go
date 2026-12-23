package router

import (
	"email-service-api/internal/handler"

	"github.com/gofiber/fiber/v2"
)

func SetupRoutes(
	app *fiber.App,
	approvalHandler *handler.ApprovalEmailHandler,
	confirmationHandler *handler.ConfirmationEmailHandler,
	denialHandler *handler.DenialEmailHandler,
	adminNotificationHandler *handler.AdminNotificationEmailHandler,
	scheduleNotificationHandler *handler.ScheduleNotificationEmailHandler,
	scheduleChangeHandler *handler.ScheduleChangeEmailHandler,
) {
	app.Get("/health", func(c *fiber.Ctx) error {
		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"status":  "ok",
			"service": "email-service-api",
		})
	})

	// Email routes group
	emailGroup := app.Group("/api/emails")
	emailGroup.Post("/approve", approvalHandler.SendApprovalEmail)
	emailGroup.Post("/confirm", confirmationHandler.SendConfirmationEmail)
	emailGroup.Post("/deny", denialHandler.SendDenialEmail)
	emailGroup.Post("/admin/notify", adminNotificationHandler.SendAdminNotificationEmail)
	emailGroup.Post("/weekly-schedule-notification", scheduleNotificationHandler.SendWeeklyScheduleNotificationEmails)
	emailGroup.Post("/schedule-change/job-created", scheduleChangeHandler.SendJobCreatedEmail)
	emailGroup.Post("/schedule-change/job-edited", scheduleChangeHandler.SendJobEditedEmail)
	emailGroup.Post("/schedule-change/job-removed", scheduleChangeHandler.SendJobRemovedEmail)
}
