package router

import (
	"cerm-api/internal/handler"

	"github.com/gofiber/fiber/v2"
)

func RegisterSupabaseRoutes(app *fiber.App, supabaseHandler *handler.SupabaseHandler) {
	if supabaseHandler == nil {
		return
	}

	// TODO: find a legitimate way to ensure authentication for this endpoint.
	storage := app.Group("/api/storage/admin")
	storage.Get("/jobs/completion-images/cleanup", supabaseHandler.DeleteExpiredCompletionImages)
}
