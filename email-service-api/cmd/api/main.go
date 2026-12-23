package main

import (
	"log"

	"email-service-api/internal/config"
	"email-service-api/internal/handler"
	"email-service-api/internal/middleware"
	httprepo "email-service-api/internal/repository/http"
	"email-service-api/internal/router"
	"email-service-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

func main() {
	cfg := config.LoadConfig()

	// Repositories
	smtpEmailRepo := httprepo.NewSMTPEmailRepository()

	// Services
	sendEmailSvc := service.NewSendEmailService(smtpEmailRepo)
	batchEmailSvc := service.NewBatchEmailService(sendEmailSvc, 4)
	approvalSvc := service.NewApprovalEmailService(sendEmailSvc)
	confirmationSvc := service.NewConfirmationEmailService(sendEmailSvc)
	denialSvc := service.NewDenialEmailService(sendEmailSvc)
	adminNotificationSvc := service.NewAdminNotificationEmailService(sendEmailSvc)
	scheduleNotificationSvc := service.NewScheduleNotificationEmailService(batchEmailSvc)
	scheduleChangeSvc := service.NewScheduleChangeEmailService(batchEmailSvc)

	// Handlers
	approvalHandler := handler.NewApprovalEmailHandler(approvalSvc)
	confirmationHandler := handler.NewConfirmationEmailHandler(confirmationSvc)
	denialHandler := handler.NewDenialEmailHandler(denialSvc)
	adminNotificationHandler := handler.NewAdminNotificationEmailHandler(adminNotificationSvc)
	scheduleNotificationHandler := handler.NewScheduleNotificationEmailHandler(scheduleNotificationSvc)
	scheduleChangeHandler := handler.NewScheduleChangeEmailHandler(scheduleChangeSvc)

	app := fiber.New(fiber.Config{
		AppName:      "email-service-api",
		ErrorHandler: middleware.JSONErrorHandler,
	})

	app.Use(middleware.PanicRecovery())
	app.Use(middleware.RequestLogger())

	// Register Routes
	router.SetupRoutes(
		app,
		approvalHandler,
		confirmationHandler,
		denialHandler,
		adminNotificationHandler,
		scheduleNotificationHandler,
		scheduleChangeHandler,
	)

	// Start Server
	log.Printf("Starting server on port %s...", cfg.Port)
	if err := app.Listen(":" + cfg.Port); err != nil {
		log.Fatalf("Server shutdown: %v", err)
	}
}
