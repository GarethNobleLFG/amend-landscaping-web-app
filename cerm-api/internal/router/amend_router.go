package router

import (
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func RegisterAmendApiRoutes(app *fiber.App, amendApiHandler *handler.AmendApiHandler) {
	amendAPI := app.Group("/api/amend", middleware.AuthMiddleware())
	amendAPI.Get("/services", middleware.RequireRole("ADMIN", "TEAM LEAD", "EMPLOYEE"), amendApiHandler.GetAll)
}
