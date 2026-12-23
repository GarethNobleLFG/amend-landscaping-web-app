package router

import (
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func RegisterJobRoutes(app *fiber.App, jobHandler *handler.JobHandler) {
	jobs := app.Group("/api/jobs/admin", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"))
	jobs.Post("/", jobHandler.Create)
	jobs.Get("/", jobHandler.GetAll)
	jobs.Get("/month", jobHandler.GetByMonthAndYear)
	jobs.Get("/week", jobHandler.GetCurrentWeekJobs)
	jobs.Get("/:id", jobHandler.GetByID)
	jobs.Put("/:id/edit-scheduled-job", jobHandler.UpdateSchedule)
	jobs.Put("/:id/completion-details", jobHandler.UpdateCompletionDetails)
	jobs.Post("/:id/un-draft", jobHandler.UnSetDraft)
	jobs.Delete("/:id", jobHandler.Delete)

	teamJobs := app.Group("/api/jobs/team", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN", "TEAM LEAD", "EMPLOYEE"))
	teamJobs.Post("/:id/start", jobHandler.SetStartTime)
	teamJobs.Get("/week", jobHandler.GetByWeekAndTeam)
	teamJobs.Put("/:id", jobHandler.Update)

	// TODO: work on getting this back under the above group with proper auth managemnt.
	// 		 The frontend uses a completely client side function hook and cannot get cookie access
	// 		 the same way as the other methods.
	nonAuthJobs := app.Group("/api/jobs")
	nonAuthJobs.Post("/:id/complete", middleware.JobCompletionUpload(), jobHandler.SetEndTime)
}
