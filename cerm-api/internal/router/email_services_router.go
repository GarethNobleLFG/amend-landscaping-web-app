package router

import (
	"cerm-api/internal/handler"

	"github.com/gofiber/fiber/v2"
)

func RegisterEmailRoutes(app *fiber.App, emailHandler *handler.EmailHandler) {
	// Register job approval and denial email endpoints
	api := app.Group("/api")
	api.Post("/jobs/approve", emailHandler.SendApprovalHandler)
	api.Post("/jobs/deny", emailHandler.SendDenialHandler)
}
