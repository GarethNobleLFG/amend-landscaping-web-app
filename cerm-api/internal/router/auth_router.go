package router

import (
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func RegisterAuthRoutes(app *fiber.App, userHandler *handler.UserHandler) {
	auth := app.Group("/api/auth")
	auth.Post("/signup", userHandler.SignUp)
	auth.Post("/signin", userHandler.SignIn)
	auth.Get("/me", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN", "TEAM LEAD", "EMPLOYEE"), userHandler.Me)

	users := app.Group("/api/users", middleware.AuthMiddleware(), middleware.RequireRole("ADMIN", "TEAM LEAD", "EMPLOYEE"))
	users.Get("/", userHandler.GetAll)
	users.Put("/:id", userHandler.Update)
	users.Get("/team-members", userHandler.GetTeamMembers)
}
