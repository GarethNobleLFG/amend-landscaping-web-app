package router

import (
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func RegisterDashboardRoutes(
	app *fiber.App,
	adminDashboardHandler *handler.AdminDashboardHandler,
	userDashboardHandler *handler.UserDashboardHandler,
) {
	admin := app.Group("/api/jobs/admin/dashboard", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"))
	admin.Get("/summary", adminDashboardHandler.GetWeeklyStatusSummary)
	admin.Get("/hours", adminDashboardHandler.GetWeeklyTeamHours)
	admin.Get("/approved-active-profiles-count", adminDashboardHandler.GetApprovedActiveProfilesCount)
	admin.Get("/weekly-payout-sum", adminDashboardHandler.GetCurrentWeekNonDraftPayoutSum)

	user := app.Group("/api/jobs/user/dashboard", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN", "TEAM LEAD", "EMPLOYEE"))
	user.Get("/completed-and-remaining-job-counts", userDashboardHandler.GetWeeklyJobCounts)
	user.Get("/hours", userDashboardHandler.GetWeeklyHoursWorked)
}
