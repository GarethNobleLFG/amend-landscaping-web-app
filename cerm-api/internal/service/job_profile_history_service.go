package service

import (
	"context"
	"errors"
	"fmt"

	"cerm-api/internal/repository"
)

type JobProfileHistoryService interface {
	GetHistoryByProfileID(ctx context.Context, profileID int64) ([]repository.JobWithProfile, error)
}

type jobProfileHistoryService struct {
	jobService JobService
}

func NewJobProfileHistoryService(jobService JobService) JobProfileHistoryService {
	return &jobProfileHistoryService{
		jobService: jobService,
	}
}

func (s *jobProfileHistoryService) GetHistoryByProfileID(ctx context.Context, profileID int64) ([]repository.JobWithProfile, error) {
	if profileID <= 0 {
		return nil, errors.New("invalid job profile ID")
	}

	jobs, err := s.jobService.GetAllJobsByProfileId(ctx, profileID)
	if err != nil {
		return nil, fmt.Errorf("failed to get job history by profile id: %w", err)
	}

	return jobs, nil
}
