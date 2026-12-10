package service

import (
	"context"
	"fmt"
)

type UserDashboardSummary struct {
	TeamID      int64   `json:"team_id"`
	Completed   int     `json:"completed"`
	Remaining   int     `json:"remaining"`
	TotalPayout float64 `json:"total_payout"`
}

type UserDashboardService interface {
	GetWeeklyJobCounts(ctx context.Context, teamID int64) (UserDashboardSummary, error)
	GetWeeklyHoursWorked(ctx context.Context, teamID int64) (float64, error)
}

type userDashboardService struct {
	jobSvc JobService
}

func NewUserDashboardService(jobSvc JobService) UserDashboardService {
	return &userDashboardService{
		jobSvc: jobSvc,
	}
}

func (s *userDashboardService) GetWeeklyJobCounts(
	ctx context.Context,
	teamID int64,
) (UserDashboardSummary, error) {
	if teamID <= 0 {
		return UserDashboardSummary{}, fmt.Errorf("invalid team ID")
	}

	counts, err := s.jobSvc.GetWeeklyCountsByTeam(ctx, teamID)
	if err != nil {
		return UserDashboardSummary{}, fmt.Errorf("failed to get weekly job counts for team %d: %w", teamID, err)
	}

	return UserDashboardSummary{
		TeamID:    teamID,
		Completed: counts.Completed,
		Remaining: counts.Remaining,
	}, nil
}

func (s *userDashboardService) GetWeeklyHoursWorked(
	ctx context.Context,
	teamID int64,
) (float64, error) {
	if teamID <= 0 {
		return 0, fmt.Errorf("invalid team ID")
	}

	totalHours, err := s.jobSvc.GetWeeklyHoursWorkedByTeam(ctx, teamID)
	if err != nil {
		return 0, fmt.Errorf("failed to get weekly hours worked for team %d: %w", teamID, err)
	}

	return totalHours, nil
}
