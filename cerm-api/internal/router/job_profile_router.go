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
	jobProfiles.Put("/:id", jobProfileHandler.Update)
	jobProfiles.Get("/approved", jobProfileHandler.GetApproved)
	jobProfiles.Get("/unapproved", jobProfileHandler.GetUnapproved)
	jobProfiles.Get("/approved/search/with-latest-job", jobProfileHandler.SearchApprovedProfilesWithLatestJob)
	jobProfiles.Get("/approved/search", jobProfileHandler.SearchApprovedByName)
	jobProfiles.Get("/:id/history", historyHandler.GetHistoryByProfileID)
	jobProfiles.Delete("/:id", jobProfileHandler.Delete)
}
