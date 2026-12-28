package router

import (
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func RegisterJobProfileRoutes(
	app *fiber.App,
	jobProfileHandler *handler.JobProfileHandler,
	historyHandler *handler.JobProfileHistoryHandler,
) {
	jobProfiles := app.Group("/api/job-profiles")
	jobProfiles.Post("/", jobProfileHandler.Create)
	jobProfiles.Put("/:id/intake-approval", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"), jobProfileHandler.IntakeApprovalUpdate)
	jobProfiles.Put("/:id/profile-management", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"), jobProfileHandler.UpdateInProfileManagement)
	jobProfiles.Get("/approved", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"), jobProfileHandler.GetApproved)
	jobProfiles.Get("/unapproved", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"), jobProfileHandler.GetUnapproved)
	jobProfiles.Get("/approved/search/with-latest-job", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"), jobProfileHandler.SearchApprovedProfilesWithLatestJob)
	jobProfiles.Get("/approved/search", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"), jobProfileHandler.SearchApprovedByName)
	jobProfiles.Get("/:id/history", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"), historyHandler.GetHistoryByProfileID)
	jobProfiles.Post("/:id/deny", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"), jobProfileHandler.DenyIntakeProfile)
	jobProfiles.Delete("/:id", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"), jobProfileHandler.Delete)
}
