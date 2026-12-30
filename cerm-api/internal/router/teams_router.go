package router

import (
	"cerm-api/internal/handler"
	"cerm-api/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func RegisterTeamRoutes(app *fiber.App, teamHandler *handler.TeamHandler) {
	teams := app.Group("/api/teams", middleware.AuthMiddleware())

	memberTeams := teams.Group("", middleware.RequireRole("ADMIN", "TEAM LEAD", "EMPLOYEE"))
	memberTeams.Get("/my-team", teamHandler.GetMyTeam)

	adminTeams := teams.Group("", middleware.RequireRole("ADMIN"))
	adminTeams.Get("/", teamHandler.GetAll)
	adminTeams.Post("/", teamHandler.Create)
	adminTeams.Put("/:id", teamHandler.Update)
	adminTeams.Delete("/:id", teamHandler.Delete)
}
