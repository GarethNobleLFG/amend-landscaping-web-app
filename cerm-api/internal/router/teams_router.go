package router

import (
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func RegisterTeamRoutes(app *fiber.App, teamHandler *handler.TeamHandler) {
	teams := app.Group("/api/teams", middleware.AuthMiddleware())
	teams.Get("/", middleware.RequireRole("ADMIN"), teamHandler.GetAll)
	teams.Post("/", middleware.RequireRole("ADMIN"), teamHandler.Create)
	teams.Get("/my-team", middleware.RequireRole("ADMIN", "TEAM LEAD", "EMPLOYEE"), teamHandler.GetMyTeam)
	teams.Put("/:id", middleware.RequireRole("ADMIN"), teamHandler.Update)
	teams.Delete("/:id", middleware.RequireRole("ADMIN"), teamHandler.Delete)
}
