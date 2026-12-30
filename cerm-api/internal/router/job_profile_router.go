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

	adminJobProfiles := jobProfiles.Group("", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"))
	adminJobProfiles.Post("/copy", jobProfileHandler.CreateCopy)
	adminJobProfiles.Put("/:id/intake-approval", jobProfileHandler.IntakeApprovalUpdate)
	adminJobProfiles.Put("/:id/profile-management", jobProfileHandler.UpdateInProfileManagement)
	adminJobProfiles.Get("/approved", jobProfileHandler.GetApproved)
	adminJobProfiles.Get("/unapproved", jobProfileHandler.GetUnapproved)
	adminJobProfiles.Get("/approved/search/with-latest-job", jobProfileHandler.SearchApprovedProfilesWithLatestJob)
	adminJobProfiles.Get("/approved/search", jobProfileHandler.SearchApprovedByName)
	adminJobProfiles.Get("/:id/history", historyHandler.GetHistoryByProfileID)
	adminJobProfiles.Post("/:id/deny", jobProfileHandler.DenyIntakeProfile)
	adminJobProfiles.Delete("/:id", jobProfileHandler.Delete)
}
