package router

import (
	"cerm-api/internal/handler"

	"github.com/gofiber/fiber/v2"
)

func SetupRoutes(
	app *fiber.App,
	jobProfileHandler *handler.JobProfileHandler,
	historyHandler *handler.JobProfileHistoryHandler,
	amendApiHandler *handler.AmendApiHandler,
	userHandler *handler.UserHandler,
	emailHandler *handler.EmailHandler,
	jobHandler *handler.JobHandler,
	teamHandler *handler.TeamHandler,
	adminDashboardHandler *handler.AdminDashboardHandler,
	userDashboardHandler *handler.UserDashboardHandler,
	supabaseHandler *handler.SupabaseHandler,
) {
	// Health Check
	app.Get("/health", func(c *fiber.Ctx) error {
		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"status": "ok",
			"db":     "connected",
		})
	})

	// Register modular route groups
	RegisterAuthRoutes(app, userHandler)
	RegisterAmendApiRoutes(app, amendApiHandler)
	RegisterJobProfileRoutes(app, jobProfileHandler, historyHandler)
	RegisterEmailRoutes(app, emailHandler)
	RegisterTeamRoutes(app, teamHandler)
	RegisterJobRoutes(app, jobHandler)
	RegisterDashboardRoutes(app, adminDashboardHandler, userDashboardHandler)
	RegisterSupabaseRoutes(app, supabaseHandler)
}
