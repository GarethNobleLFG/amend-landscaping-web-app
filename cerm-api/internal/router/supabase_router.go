package router

import (
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func RegisterSupabaseRoutes(app *fiber.App, supabaseHandler *handler.SupabaseHandler) {
	if supabaseHandler == nil {
		return
	}

	storage := app.Group("/api/storage/admin", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"))
	storage.Get("/jobs/completion-images/cleanup", supabaseHandler.DeleteExpiredCompletionImages)
}
