package main

import (
	"log"

	"cerm-api/internal/database"
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"
	"cerm-api/internal/repository"
	httprepo "cerm-api/internal/repository/http"
	"cerm-api/internal/router"
	"cerm-api/internal/service"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
)

func main() {
	db, err := database.ConnectDB()
	if err != nil {
		log.Fatalf("Failed to connect to DB: %v", err)
	}
	defer db.Close()

	app := fiber.New(fiber.Config{
		BodyLimit:    50 * 1024 * 1024,
		ErrorHandler: middleware.JSONErrorHandler,
	})

	app.Use(middleware.PanicRecovery())
	app.Use(middleware.RequestLogger())

	app.Use(cors.New(cors.Config{
		AllowOrigins:     "http://localhost:5173,http://localhost:5175,http://localhost:3000,https://cerm-frontend-prod-865450198322.us-east1.run.app,https://amendportal.com",
		AllowHeaders:     "Origin,Content-Type,Accept,Authorization",
		AllowMethods:     "GET,POST,PUT,DELETE,OPTIONS",
		AllowCredentials: true,
		Next: func(c *fiber.Ctx) bool {
			return c.Get("Origin") == ""
		},
	}))

	// --- Repositories ---
	jobProfileRepo := repository.NewJobProfileRepository(db)
	jobRepo := repository.NewJobRepository(db)
	amendApiRepo := httprepo.NewAmendApiHttpRepository()
	userRepo := repository.NewUserRepository(db)
	emailRepo := httprepo.NewHTTPEmailRepository()
	teamRepo := repository.NewTeamRepository(db)
	adminDashboardRepo := repository.NewAdminDashboardRepository(db)
	supabaseHTTPRepo, err := httprepo.NewSupabaseHTTPRepo()
	if err != nil {
		log.Printf("Warning: Supabase HTTP repository disabled: %v", err)
	}

	// --- Services ---
	userService := service.NewUserService(userRepo)
	emailService := service.NewEmailService(emailRepo, userService)
	jobProfileService := service.NewJobProfileService(jobProfileRepo, emailService)
	teamService := service.NewTeamService(teamRepo)
	supabaseService, err := service.NewSupabaseService(supabaseHTTPRepo)
	if err != nil {
		log.Printf("Warning: Supabase storage service disabled: %v", err)
	}
	jobService := service.NewJobService(jobRepo, jobProfileRepo, supabaseService, emailService, userService, teamService)
	historyService := service.NewJobProfileHistoryService(jobService)
	amendApiService := service.NewAmendApiService(amendApiRepo)
	adminDashboardService := service.NewAdminDashboardService(adminDashboardRepo, teamService, jobProfileService, jobService)
	userDashboardService := service.NewUserDashboardService(jobService)

	// --- Handlers ---
	jobProfileHandler := handler.NewJobProfileHandler(jobProfileService)
	historyHandler := handler.NewJobProfileHistoryHandler(historyService)
	amendApiHandler := handler.NewAmendApiHandler(amendApiService)
	userHandler := handler.NewUserHandler(userService)
	emailHandler := handler.NewEmailHandler(emailService)
	jobHandler := handler.NewJobHandler(jobService)
	teamHandler := handler.NewTeamHandler(teamService)
	adminDashboardHandler := handler.NewAdminDashboardHandler(adminDashboardService)
	userDashboardHandler := handler.NewUserDashboardHandler(userDashboardService)
	supabaseHandler := handler.NewSupabaseHandler(supabaseService)

	router.SetupRoutes(
		app,
		jobProfileHandler,
		historyHandler,
		amendApiHandler,
		userHandler,
		emailHandler,
		jobHandler,
		teamHandler,
		adminDashboardHandler,
		userDashboardHandler,
		supabaseHandler,
	)

	log.Fatal(app.Listen(":8080"))
}
