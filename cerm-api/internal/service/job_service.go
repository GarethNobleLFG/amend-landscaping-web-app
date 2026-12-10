package service

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"cerm-api/internal/enums"
	"cerm-api/internal/model"
	"cerm-api/internal/repository"
	"cerm-api/pkg/utils"
)

const MaxCompletionImages = 3

type CompletionImageInput struct {
	Filename    string
	ContentType string
	Data        []byte
}

type JobService interface {
	CreateJob(
		ctx context.Context,
		jobProfileID int64,
		teamID *int64,
		jobPayout *float64,
		scheduledDay time.Time,
		notes *string,
		servicesRequested json.RawMessage,
		draft bool,
		repeatInterval enums.RepeatInterval,
		repeatOccurrences int,
	) ([]int64, error)
	GetJobByID(ctx context.Context, id int64) (*repository.JobWithProfile, error)
	GetAllJobsByProfileId(ctx context.Context, jobProfileID int64) ([]repository.JobWithProfile, error)
	GetAllJobs(ctx context.Context) ([]repository.JobWithProfile, error)
	GetByMonthAndYear(ctx context.Context, month int, year int) ([]repository.JobWithProfile, error)
	GetByWeekAndTeam(ctx context.Context, teamID int64, startDate time.Time, endDate time.Time) ([]repository.JobWithProfile, error)
	GetCurrentWeekJobs(ctx context.Context) ([]repository.WeeklyJobItem, error)
	GetCurrentWeekNonDraftPayoutSum(ctx context.Context) (float64, error)
	GetWeeklyHoursWorkedByTeam(ctx context.Context, teamID int64) (float64, error)
	GetWeeklyCountsByTeam(ctx context.Context, teamID int64) (repository.WeeklyJobCompletionCounts, error)
	UpdateJob(ctx context.Context, id int64, teamID *int64, name *string, email *string, phoneNumber *string, address *string, jobPayout *float64, scheduledDay time.Time, startTime *time.Time, endTime *time.Time, notes *string, customerSubmittedNotes *string, completedNotes *string, servicesRequested json.RawMessage, draft bool) error
	UpdateSchedule(ctx context.Context, id int64, scheduledDay time.Time, notes *string, servicesRequested json.RawMessage) error
	SetStartTime(ctx context.Context, id int64, startTime time.Time) error
	SetEndTime(ctx context.Context, id int64, endTime time.Time, completedNotes *string, images []CompletionImageInput) ([]string, error)
	UnSetDraft(ctx context.Context, id int64) error
	DeleteJob(ctx context.Context, id int64) error
}

type jobService struct {
	jobRepo        repository.JobRepository
	jobProfileRepo JobProfileService
	supabaseSvc    SupabaseService
}

func NewJobService(jobRepo repository.JobRepository, jobProfileRepo JobProfileService, supabaseSvc SupabaseService) JobService {
	return &jobService{
		jobRepo:        jobRepo,
		jobProfileRepo: jobProfileRepo,
		supabaseSvc:    supabaseSvc,
	}
}

// CreateJob looks up the JobProfile by jobProfileID and creates one or more job records
// based on the provided repeat interval and occurrence count.
func (s *jobService) CreateJob(
	ctx context.Context,
	jobProfileID int64,
	teamID *int64,
	jobPayout *float64,
	scheduledDay time.Time,
	notes *string,
	servicesRequested json.RawMessage,
	draft bool,
	repeatInterval enums.RepeatInterval,
	repeatOccurrences int,
) ([]int64, error) {
	if jobProfileID <= 0 {
		return nil, fmt.Errorf("invalid job profile ID")
	}
	if jobPayout != nil && *jobPayout < 0 {
		return nil, fmt.Errorf("invalid job payout: cannot be negative")
	}
	if repeatOccurrences < 0 {
		return nil, fmt.Errorf("invalid repeat occurrences: cannot be negative")
	}
	if repeatInterval != "" && repeatInterval != enums.RepeatNone &&
		repeatInterval != enums.RepeatWeekly && repeatInterval != enums.RepeatBiweekly &&
		repeatInterval != enums.RepeatMonthly {
		return nil, fmt.Errorf("invalid repeat interval: %q", repeatInterval)
	}

	profile, err := s.jobProfileRepo.GetJobProfileByID(ctx, jobProfileID)
	if err != nil {
		return nil, fmt.Errorf("service failed to fetch job profile: %w", err)
	}
	if profile == nil {
		return nil, fmt.Errorf("job profile not found")
	}

	name := profile.Name
	email := profile.Email
	phoneNumber := profile.PhoneNumber
	address := utils.FormatProfileAddress(profile.Address, profile.City, profile.State, profile.Zip)

	var customerSubmittedNotes *string
	if profile.Description != nil {
		descCopy := *profile.Description
		customerSubmittedNotes = &descCopy
	}

	// If no per-job services were explicitly passed, default to the profile's requested services
	resolvedServices := servicesRequested
	if len(resolvedServices) == 0 && len(profile.ServicesRequested) > 0 {
		resolvedServices = append(json.RawMessage(nil), profile.ServicesRequested...)
	}

	count := repeatOccurrences
	if count == 0 || repeatInterval == "" || repeatInterval == enums.RepeatNone {
		count = 1
	}

	createdIDs := make([]int64, 0, count)

	for i := 0; i < count; i++ {
		nextScheduledPtr := utils.AdvanceTime(&scheduledDay, repeatInterval, i)
		nextScheduled := scheduledDay
		if nextScheduledPtr != nil {
			nextScheduled = *nextScheduledPtr
		}

		var payoutCopy *float64
		if jobPayout != nil {
			val := *jobPayout
			payoutCopy = &val
		}

		var notesCopy *string
		if notes != nil {
			val := *notes
			notesCopy = &val
		}

		var servicesCopy json.RawMessage
		if len(resolvedServices) > 0 {
			servicesCopy = append(json.RawMessage(nil), resolvedServices...)
		}

		job := &model.Job{
			JobProfileID:           jobProfileID,
			TeamID:                 teamID,
			Name:                   &name,
			Email:                  &email,
			PhoneNumber:            &phoneNumber,
			Address:                &address,
			JobPayout:              payoutCopy,
			ScheduledDay:           nextScheduled,
			StartTime:              nil,
			EndTime:                nil,
			Notes:                  notesCopy,
			CustomerSubmittedNotes: customerSubmittedNotes,
			ServicesRequested:      servicesCopy,
			Draft:                  draft,
		}

		id, err := s.jobRepo.Create(ctx, job)
		if err != nil {
			return nil, fmt.Errorf("service failed to create job occurrence %d: %w", i+1, err)
		}

		createdIDs = append(createdIDs, id)
	}

	return createdIDs, nil
}

// GetJobByID retrieves a single job by ID
func (s *jobService) GetJobByID(ctx context.Context, id int64) (*repository.JobWithProfile, error) {
	if id <= 0 {
		return nil, fmt.Errorf("invalid job ID")
	}

	job, err := s.jobRepo.GetByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("service failed to get job by id: %w", err)
	}

	return job, nil
}

// GetAllJobsByProfileId retrieves all job records for a given job profile ID (including drafts)
func (s *jobService) GetAllJobsByProfileId(ctx context.Context, jobProfileID int64) ([]repository.JobWithProfile, error) {
	if jobProfileID <= 0 {
		return nil, fmt.Errorf("invalid job profile ID")
	}

	jobs, err := s.jobRepo.GetAllJobsByProfileId(ctx, jobProfileID)
	if err != nil {
		return nil, fmt.Errorf("service failed to get jobs by profile id: %w", err)
	}

	return jobs, nil
}

// GetAllJobs retrieves all scheduled jobs
func (s *jobService) GetAllJobs(ctx context.Context) ([]repository.JobWithProfile, error) {
	jobs, err := s.jobRepo.GetAll(ctx)
	if err != nil {
		return nil, fmt.Errorf("service failed to get all jobs: %w", err)
	}

	return jobs, nil
}

// GetByMonthAndYear retrieves all jobs for a given month and year with validation
func (s *jobService) GetByMonthAndYear(ctx context.Context, month int, year int) ([]repository.JobWithProfile, error) {
	if month < 1 || month > 12 {
		return nil, fmt.Errorf("invalid month: must be between 1 and 12")
	}
	if year < 2000 || year > 2100 {
		return nil, fmt.Errorf("invalid year")
	}

	jobs, err := s.jobRepo.GetByMonthAndYear(ctx, month, year)
	if err != nil {
		return nil, fmt.Errorf("service failed to get jobs by month and year: %w", err)
	}

	return jobs, nil
}

// GetByWeekAndTeam retrieves jobs for a specific team within the given week date range
func (s *jobService) GetByWeekAndTeam(ctx context.Context, teamID int64, startDate time.Time, endDate time.Time) ([]repository.JobWithProfile, error) {
	normalizedStart := time.Date(startDate.Year(), startDate.Month(), startDate.Day(), 0, 0, 0, 0, startDate.Location())
	normalizedEnd := time.Date(endDate.Year(), endDate.Month(), endDate.Day(), 23, 59, 59, 999999999, endDate.Location())

	jobs, err := s.jobRepo.GetByWeekAndTeam(ctx, teamID, normalizedStart, normalizedEnd)
	if err != nil {
		return nil, fmt.Errorf("service failed to get jobs by week and team: %w", err)
	}

	return jobs, nil
}

func (s *jobService) GetCurrentWeekJobs(ctx context.Context) ([]repository.WeeklyJobItem, error) {
	normalizedStart, normalizedEnd := utils.CurrentESTWeekRange(time.Now())

	jobs, err := s.jobRepo.GetNamesByDateRange(ctx, normalizedStart, normalizedEnd)
	if err != nil {
		return nil, fmt.Errorf("service failed to get current week jobs in EST: %w", err)
	}

	return jobs, nil
}

func (s *jobService) GetCurrentWeekNonDraftPayoutSum(ctx context.Context) (float64, error) {
	normalizedStart, normalizedEnd := utils.CurrentESTWeekRange(time.Now())

	total, err := s.jobRepo.GetWeeklyNonDraftPayoutSum(ctx, normalizedStart, normalizedEnd)
	if err != nil {
		return 0, fmt.Errorf("service failed to get current week non-draft job payout sum in EST: %w", err)
	}

	return total, nil
}

// GetWeeklyHoursWorkedByTeam returns total hours worked for non-draft jobs
// assigned to teamID during the current EST week.
func (s *jobService) GetWeeklyHoursWorkedByTeam(
	ctx context.Context,
	teamID int64,
) (float64, error) {
	if teamID <= 0 {
		return 0, fmt.Errorf("invalid team ID: %d", teamID)
	}

	startDate, endDate := utils.CurrentESTWeekRange(time.Now())

	totalHours, err := s.jobRepo.GetWeeklyHoursWorkedByTeam(ctx, teamID, startDate, endDate)
	if err != nil {
		return 0, fmt.Errorf("failed to get weekly hours worked for team %d: %w", teamID, err)
	}

	return totalHours, nil
}

// GetWeeklyCountsByTeam returns completed and remaining non-draft job counts
// for a specific team during the current EST week.
func (s *jobService) GetWeeklyCountsByTeam(
	ctx context.Context,
	teamID int64,
) (repository.WeeklyJobCompletionCounts, error) {
	if teamID <= 0 {
		return repository.WeeklyJobCompletionCounts{}, fmt.Errorf("invalid team ID")
	}

	normalizedStart, normalizedEnd := utils.CurrentESTWeekRange(time.Now())

	counts, err := s.jobRepo.GetWeeklyCountsByTeam(ctx, teamID, normalizedStart, normalizedEnd)
	if err != nil {
		return repository.WeeklyJobCompletionCounts{}, fmt.Errorf("service failed to get weekly job counts by team: %w", err)
	}

	return counts, nil
}

// UpdateJob updates an existing job record
func (s *jobService) UpdateJob(ctx context.Context, id int64, teamID *int64, name *string, email *string, phoneNumber *string, address *string, jobPayout *float64, scheduledDay time.Time, startTime *time.Time, endTime *time.Time, notes *string, customerSubmittedNotes *string, completedNotes *string, servicesRequested json.RawMessage, draft bool) error {
	if id <= 0 {
		return fmt.Errorf("invalid job ID")
	}
	if jobPayout != nil && *jobPayout < 0 {
		return fmt.Errorf("invalid job payout: cannot be negative")
	}

	job := &model.Job{
		ID:                     id,
		TeamID:                 teamID,
		Name:                   name,
		Email:                  email,
		PhoneNumber:            phoneNumber,
		Address:                address,
		JobPayout:              jobPayout,
		ScheduledDay:           scheduledDay,
		StartTime:              startTime,
		EndTime:                endTime,
		Notes:                  notes,
		CustomerSubmittedNotes: customerSubmittedNotes,
		CompletedNotes:         completedNotes,
		ServicesRequested:      servicesRequested,
		Draft:                  draft,
	}

	err := s.jobRepo.Update(ctx, job)
	if err != nil {
		return fmt.Errorf("service failed to update job: %w", err)
	}

	return nil
}

// UpdateSchedule updates scheduled_day, notes, and services_requested without altering time tracking fields
func (s *jobService) UpdateSchedule(
	ctx context.Context,
	id int64,
	scheduledDay time.Time,
	notes *string,
	servicesRequested json.RawMessage,
) error {
	if id <= 0 {
		return fmt.Errorf("invalid job ID")
	}
	if scheduledDay.IsZero() {
		return fmt.Errorf("scheduled day is required")
	}

	var normalizedNotes *string
	if notes != nil {
		trimmed := strings.TrimSpace(*notes)
		if trimmed != "" {
			normalizedNotes = &trimmed
		}
	}

	if err := s.jobRepo.UpdateSchedule(ctx, id, scheduledDay, normalizedNotes, servicesRequested); err != nil {
		return fmt.Errorf("service failed to update job schedule: %w", err)
	}

	return nil
}

// SetStartTime records when a job starts and clears end_time so it is not marked completed
func (s *jobService) SetStartTime(ctx context.Context, id int64, startTime time.Time) error {
	if id <= 0 {
		return fmt.Errorf("invalid job ID")
	}

	ts := startTime
	if ts.IsZero() {
		ts = time.Now().UTC()
	}

	if err := s.jobRepo.SetStartTime(ctx, id, ts); err != nil {
		return fmt.Errorf("service failed to set job start time: %w", err)
	}

	return nil
}

// SetEndTime records when a job ends (marking it completed via non-null end_time),
// saves optional completion notes, and uploads up to 3 completion images.
func (s *jobService) SetEndTime(
	ctx context.Context,
	id int64,
	endTime time.Time,
	completedNotes *string,
	images []CompletionImageInput,
) ([]string, error) {
	if id <= 0 {
		return nil, fmt.Errorf("invalid job ID")
	}
	if len(images) > MaxCompletionImages {
		return nil, fmt.Errorf("cannot upload more than %d completion images", MaxCompletionImages)
	}

	ts := endTime
	if ts.IsZero() {
		ts = time.Now().UTC()
	}

	var normalizedNotes *string
	if completedNotes != nil {
		trimmed := strings.TrimSpace(*completedNotes)
		if trimmed != "" {
			normalizedNotes = &trimmed
		}
	}

	uploadedURLs := make([]string, 0, len(images))
	for _, img := range images {
		if s.supabaseSvc == nil {
			return nil, fmt.Errorf("supabase storage service is not configured")
		}
		url, err := s.supabaseSvc.UploadJobCompletionImage(ctx, id, img.Filename, img.ContentType, img.Data)
		if err != nil {
			return nil, fmt.Errorf("service failed to upload completion image: %w", err)
		}
		uploadedURLs = append(uploadedURLs, url)
	}

	if err := s.jobRepo.SetEndTime(ctx, id, ts, normalizedNotes, uploadedURLs); err != nil {
		return nil, fmt.Errorf("service failed to set job end time: %w", err)
	}

	return uploadedURLs, nil
}

// SetDraft unsets a job as a draft (draft = false)
func (s *jobService) UnSetDraft(ctx context.Context, id int64) error {
	if id <= 0 {
		return fmt.Errorf("invalid job ID")
	}

	if err := s.jobRepo.UnSetDraft(ctx, id); err != nil {
		return fmt.Errorf("service failed to set job draft: %w", err)
	}

	return nil
}

// DeleteJob removes a job record by ID
func (s *jobService) DeleteJob(ctx context.Context, id int64) error {
	if id <= 0 {
		return fmt.Errorf("invalid job ID")
	}

	err := s.jobRepo.Delete(ctx, id)
	if err != nil {
		return fmt.Errorf("service failed to delete job: %w", err)
	}

	return nil
}
