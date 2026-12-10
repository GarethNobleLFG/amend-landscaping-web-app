package router

import (
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func RegisterDashboardRoutes(
	app *fiber.App,
	adminDashboardHandler *handler.AdminDashboardHandler,
) {
	admin := app.Group("/api/jobs/admin/dashboard", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"))
	admin.Get("/summary", adminDashboardHandler.GetWeeklyStatusSummary)
	admin.Get("/hours", adminDashboardHandler.GetWeeklyTeamHours)
	admin.Get("/approved-active-profiles-count", adminDashboardHandler.GetApprovedActiveProfilesCount)
	admin.Get("/payouts", adminDashboardHandler.GetCurrentWeekNonDraftPayoutSum)

	// TODO: add in user dashboard routes.
}
