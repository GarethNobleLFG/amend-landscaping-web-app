package router

import (
	"cerm-api/internal/handler"

	"github.com/gofiber/fiber/v2"
)

func RegisterEmailRoutes(app *fiber.App, emailHandler *handler.EmailHandler) {
	api := app.Group("/api/emails")
	api.Get("/schedule/weekly-schedule-notification", emailHandler.SendWeeklyScheduleNotification)
}
