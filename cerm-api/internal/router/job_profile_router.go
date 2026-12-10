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
	jobProfiles := app.Group("/api/job-profiles", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"))
	jobProfiles.Post("/", jobProfileHandler.Create)
	jobProfiles.Put("/:id/intake-approval", jobProfileHandler.IntakeApprovalUpdate)
	jobProfiles.Put("/:id/profile-management", jobProfileHandler.UpdateInProfileManagement)
	jobProfiles.Get("/approved", jobProfileHandler.GetApproved)
	jobProfiles.Get("/unapproved", jobProfileHandler.GetUnapproved)
	jobProfiles.Get("/approved/search/with-latest-job", jobProfileHandler.SearchApprovedProfilesWithLatestJob)
	jobProfiles.Get("/approved/search", jobProfileHandler.SearchApprovedByName)
	jobProfiles.Get("/:id/history", historyHandler.GetHistoryByProfileID)
	jobProfiles.Post("/:id/deny", jobProfileHandler.DenyIntakeProfile)
	jobProfiles.Delete("/:id", jobProfileHandler.Delete)
}
