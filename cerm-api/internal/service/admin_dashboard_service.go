package service

import (
	"context"
	"fmt"
	"time"

	"cerm-api/internal/model"
	"cerm-api/internal/repository"
)

type AdminDashboardService interface {
	GetCurrentWeekJobStatusSummary(ctx context.Context) (*repository.WeeklyJobStatusSummary, error)
	GetCurrentWeekTeamHours(ctx context.Context) ([]repository.TeamHoursWorked, error)
}

type adminDashboardService struct {
	repo        repository.AdminDashboardRepository
	teamService TeamService
}

func NewAdminDashboardService(
	repo repository.AdminDashboardRepository,
	teamService TeamService,
) AdminDashboardService {
	return &adminDashboardService{
		repo:        repo,
		teamService: teamService,
	}
}

func currentESTWeekRange(now time.Time) (time.Time, time.Time) {
	est := time.FixedZone("EST", -5*3600)
	nowEST := now.In(est)

	// Days since Monday (Monday = 0, Tuesday = 1, ..., Sunday = 6)
	daysSinceMonday := (int(nowEST.Weekday()) + 6) % 7

	monday := nowEST.AddDate(0, 0, -daysSinceMonday)
	sunday := monday.AddDate(0, 0, 6)

	startDate := time.Date(monday.Year(), monday.Month(), monday.Day(), 0, 0, 0, 0, est)
	endDate := time.Date(sunday.Year(), sunday.Month(), sunday.Day(), 23, 59, 59, 999999999, est)

	return startDate, endDate
}

func (s *adminDashboardService) GetCurrentWeekJobStatusSummary(
	ctx context.Context,
) (*repository.WeeklyJobStatusSummary, error) {
	if _, err := s.teamService.GetAll(ctx); err != nil {
		return nil, fmt.Errorf("failed to load teams: %w", err)
	}

	startDate, endDate := currentESTWeekRange(time.Now())
	summary, err := s.repo.GetWeeklyJobStatusSummary(ctx, startDate, endDate, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to get weekly job status summary: %w", err)
	}

	return summary, nil
}

func (s *adminDashboardService) GetCurrentWeekTeamHours(
	ctx context.Context,
) ([]repository.TeamHoursWorked, error) {
	teams, err := s.teamService.GetAll(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to load teams: %w", err)
	}

	startDate, endDate := currentESTWeekRange(time.Now())
	rows, err := s.repo.GetWeeklyTeamHours(ctx, startDate, endDate, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to get weekly team hours: %w", err)
	}

	byTeam := make(map[int64]repository.TeamHoursWorked, len(rows))
	for _, r := range rows {
		if r.TeamID != nil {
			byTeam[*r.TeamID] = r
		}
	}

	result := make([]repository.TeamHoursWorked, 0, len(teams))
	for _, t := range teams {
		if t == nil {
			continue
		}
		id := int64(t.ID)
		if row, ok := byTeam[id]; ok {
			result = append(result, row)
			continue
		}

		color := ""
		if t.TeamColor != nil {
			color = *t.TeamColor
		}
		result = append(result, repository.TeamHoursWorked{
			TeamID:    &id,
			TeamName:  t.Name,
			TeamColor: color,
		})
	}

	return result, nil
}

var _ []*model.Team
