package router

import (
	"database/sql"

	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"
	"cerm-api/internal/repository"
	"cerm-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

func RegisterJobRoutes(app *fiber.App, db *sql.DB) {
	jobRepo := repository.NewJobRepository(db)
	jobProfileRepo := repository.NewJobProfileRepository(db)
	jobProfileSvc := service.NewJobProfileService(jobProfileRepo)
	jobSvc := service.NewJobService(jobRepo, jobProfileSvc)
	jobHandler := handler.NewJobHandler(jobSvc)

	jobs := app.Group("/api/jobs/admin", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"))
	jobs.Post("/", jobHandler.Create)
	jobs.Get("/", jobHandler.GetAll)
	jobs.Get("/month", jobHandler.GetByMonthAndYear)
	jobs.Get("/:id", jobHandler.GetByID)
	jobs.Post("/:id/start", jobHandler.SetStartTime)
	jobs.Post("/:id/complete", jobHandler.SetEndTime)
	jobs.Put("/:id/edit-scheduled-job", jobHandler.UpdateSchedule)
	jobs.Post("/:id/un-draft", jobHandler.UnSetDraft)
	jobs.Delete("/:id", jobHandler.Delete)

	teamJobs := app.Group("/api/jobs/team", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN", "TEAM LEAD", "EMPLOYEE"))
	teamJobs.Get("/week", jobHandler.GetByWeekAndTeam)
	teamJobs.Put("/:id", jobHandler.Update)
}
