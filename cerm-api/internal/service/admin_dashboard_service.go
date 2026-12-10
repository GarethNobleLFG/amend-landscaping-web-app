package service

import (
	"context"
	"fmt"
	"time"

	"cerm-api/internal/model"
	"cerm-api/internal/repository"
	"cerm-api/pkg/utils"
)

type AdminDashboardService interface {
	GetCurrentWeekJobStatusSummary(ctx context.Context) (*repository.WeeklyJobStatusSummary, error)
	GetCurrentWeekTeamHours(ctx context.Context) ([]repository.TeamHoursWorked, error)
	GetApprovedActiveProfilesCount(ctx context.Context) (int, error)
	GetCurrentWeekNonDraftPayoutSum(ctx context.Context) (float64, error)
}

type adminDashboardService struct {
	repo              repository.AdminDashboardRepository
	teamService       TeamService
	jobProfileService JobProfileService
	jobService        JobService
}

func NewAdminDashboardService(
	repo repository.AdminDashboardRepository,
	teamService TeamService,
	jobProfileService JobProfileService,
	jobService JobService,
) AdminDashboardService {
	return &adminDashboardService{
		repo:              repo,
		teamService:       teamService,
		jobProfileService: jobProfileService,
		jobService:        jobService,
	}
}

func (s *adminDashboardService) GetCurrentWeekJobStatusSummary(
	ctx context.Context,
) (*repository.WeeklyJobStatusSummary, error) {
	if _, err := s.teamService.GetAll(ctx); err != nil {
		return nil, fmt.Errorf("failed to load teams: %w", err)
	}

	startDate, endDate := utils.CurrentESTWeekRange(time.Now())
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

	startDate, endDate := utils.CurrentESTWeekRange(time.Now())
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

func (s *adminDashboardService) GetApprovedActiveProfilesCount(
	ctx context.Context,
) (int, error) {
	count, err := s.jobProfileService.CountApprovedAndActive(ctx)
	if err != nil {
		return 0, fmt.Errorf("failed to get approved and active job profiles count: %w", err)
	}
	return count, nil
}

func (s *adminDashboardService) GetCurrentWeekNonDraftPayoutSum(
	ctx context.Context,
) (float64, error) {
	total, err := s.jobService.GetCurrentWeekNonDraftPayoutSum(ctx)
	if err != nil {
		return 0, fmt.Errorf("failed to get current week non-draft job payout sum: %w", err)
	}
	return total, nil
}

var _ []*model.Team
