package router

import (
	"database/sql"
	"log"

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

	supabaseSvc, err := service.NewSupabaseService()
	if err != nil {
		log.Printf("Warning: Supabase storage service disabled: %v", err)
	}

	jobSvc := service.NewJobService(jobRepo, jobProfileSvc, supabaseSvc)
	jobHandler := handler.NewJobHandler(jobSvc)

	jobs := app.Group("/api/jobs/admin", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN"))
	jobs.Post("/", jobHandler.Create)
	jobs.Get("/", jobHandler.GetAll)
	jobs.Get("/month", jobHandler.GetByMonthAndYear)
	jobs.Get("/:id", jobHandler.GetByID)
	jobs.Put("/:id/edit-scheduled-job", jobHandler.UpdateSchedule)
	jobs.Post("/:id/un-draft", jobHandler.UnSetDraft)
	jobs.Delete("/:id", jobHandler.Delete)

	teamJobs := app.Group("/api/jobs/team", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN", "TEAM LEAD", "EMPLOYEE"))
	teamJobs.Post("/:id/start", jobHandler.SetStartTime)
	teamJobs.Get("/week", jobHandler.GetByWeekAndTeam)
	teamJobs.Put("/:id", jobHandler.Update)

	// TODO: work on getting this back under the above group with proper auth managemnt.
	// 		 The frontend uses a completely client side function hook and cannot get cookie access
	// 		 the same way as the other methods.
	nonAuthJobs := app.Group("/api/jobs/no-auth")
	nonAuthJobs.Post("/:id/complete", middleware.JobCompletionUpload(), jobHandler.SetEndTime)
}
