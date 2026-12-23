package repository

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"time"

	"cerm-api/internal/model"

	"github.com/lib/pq"
)

type JobRepository interface {
	Create(ctx context.Context, job *model.Job) (int64, error)
	GetByID(ctx context.Context, id int64) (*JobWithProfile, error)
	GetAllJobsByProfileId(ctx context.Context, jobProfileID int64) ([]JobWithProfile, error)
	GetAll(ctx context.Context) ([]JobWithProfile, error)
	GetByMonthAndYear(ctx context.Context, month int, year int) ([]JobWithProfile, error)
	GetByWeekAndTeam(ctx context.Context, teamID int64, startDate time.Time, endDate time.Time) ([]JobWithProfile, error)
	GetNamesByDateRange(ctx context.Context, startDate time.Time, endDate time.Time) ([]WeeklyJobItem, error)
	GetWeeklyNonDraftPayoutSum(ctx context.Context, startDate time.Time, endDate time.Time) (float64, error)
	GetWeeklyHoursWorkedByTeam(ctx context.Context, teamID int64, startDate time.Time, endDate time.Time) (float64, error)
	GetWeeklyCountsByTeam(ctx context.Context, teamID int64, startDate time.Time, endDate time.Time) (WeeklyJobCompletionCounts, error)
	Update(ctx context.Context, job *model.Job) error
	UpdateCompletionDetails(ctx context.Context, id int64, startTime *time.Time, endTime *time.Time, completedNotes *string) error
	UpdateSchedule(ctx context.Context, id int64, scheduledDay time.Time, notes *string, servicesRequested json.RawMessage) error
	SetStartTime(ctx context.Context, id int64, startTime time.Time) error
	SetEndTime(ctx context.Context, id int64, endTime time.Time, completedNotes *string, completionImages []string) error
	UnSetDraft(ctx context.Context, id int64) error
	Delete(ctx context.Context, id int64) error
}

type jobRepo struct {
	db *sql.DB
}

type JobWithProfile struct {
	ID                     int64           `json:"id"`
	TeamID                 *int64          `json:"team_id,omitempty"`
	Name                   *string         `json:"name,omitempty"`
	Email                  *string         `json:"email,omitempty"`
	PhoneNumber            *string         `json:"phone_number,omitempty"`
	Address                *string         `json:"address,omitempty"`
	JobPayout              *float64        `json:"job_payout,omitempty"`
	ScheduledDay           time.Time       `json:"scheduled_day"`
	StartTime              *time.Time      `json:"start_time,omitempty"`
	EndTime                *time.Time      `json:"end_time,omitempty"`
	Notes                  *string         `json:"notes,omitempty"`
	CustomerSubmittedNotes *string         `json:"customer_submitted_notes,omitempty"`
	CompletedNotes         *string         `json:"completed_notes,omitempty"`
	CompletionImages       []string        `json:"completion_images"`
	ServicesRequested      json.RawMessage `json:"services_requested"`
	Draft                  bool            `json:"draft"`
}

type WeeklyJobItem struct {
	ID               int64      `json:"id" db:"id"`
	TeamID           *int64     `json:"team_id" db:"team_id"`
	Name             string     `json:"name" db:"name"`
	ScheduledDay     time.Time  `json:"scheduled_day" db:"scheduled_day"`
	StartTime        *time.Time `json:"start_time,omitempty" db:"start_time"`
	EndTime          *time.Time `json:"end_time,omitempty" db:"end_time"`
	CompletedNotes   *string    `json:"completed_notes,omitempty"`
	CompletionImages []string   `json:"completion_images"`
}

type WeeklyJobCompletionCounts struct {
	Completed int `json:"completed"`
	Remaining int `json:"remaining"`
}

func NewJobRepository(db *sql.DB) JobRepository {
	return &jobRepo{db: db}
}

const jobSelectColumns = `
	id, team_id, name, email, phone_number, address, job_payout,
	scheduled_day, start_time, end_time, notes, customer_submitted_notes, completed_notes, completion_images, services_requested, draft
`

type rowScanner interface {
	Scan(dest ...any) error
}

func scanJobRow(scanner rowScanner) (JobWithProfile, error) {
	var res JobWithProfile
	err := scanner.Scan(
		&res.ID,
		&res.TeamID,
		&res.Name,
		&res.Email,
		&res.PhoneNumber,
		&res.Address,
		&res.JobPayout,
		&res.ScheduledDay,
		&res.StartTime,
		&res.EndTime,
		&res.Notes,
		&res.CustomerSubmittedNotes,
		&res.CompletedNotes,
		pq.Array(&res.CompletionImages),
		&res.ServicesRequested,
		&res.Draft,
	)
	if err != nil {
		return res, err
	}
	if res.CompletionImages == nil {
		res.CompletionImages = []string{}
	}
	return res, nil
}

// Create inserts a new job record and returns its generated ID
// Create inserts a new job record and returns its generated ID
func (r *jobRepo) Create(ctx context.Context, job *model.Job) (int64, error) {
	if len(job.ServicesRequested) == 0 {
		job.ServicesRequested = []byte("{}")
	}

	query := `
		INSERT INTO jobs (
			job_profile_id, team_id, name, email, phone_number, address, job_payout,
			scheduled_day, notes, customer_submitted_notes, services_requested, draft
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
		RETURNING id
	`
	var id int64
	err := r.db.QueryRowContext(
		ctx,
		query,
		job.JobProfileID,
		job.TeamID,
		job.Name,
		job.Email,
		job.PhoneNumber,
		job.Address,
		job.JobPayout,
		job.ScheduledDay,
		job.Notes,
		job.CustomerSubmittedNotes,
		job.ServicesRequested,
		job.Draft,
	).Scan(&id)

	if err != nil {
		return 0, fmt.Errorf("failed to create job: %w", err)
	}

	return id, nil
}

// GetByID retrieves a single job by its primary key ID
func (r *jobRepo) GetByID(ctx context.Context, id int64) (*JobWithProfile, error) {
	query := fmt.Sprintf(`
		SELECT %s
		FROM jobs
		WHERE id = $1
	`, jobSelectColumns)

	res, err := scanJobRow(r.db.QueryRowContext(ctx, query, id))
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("job not found")
		}
		return nil, fmt.Errorf("failed to get job by id: %w", err)
	}

	return &res, nil
}

// GetAllJobsByProfileId retrieves all job records for a given job_profile_id (including drafts) ordered by scheduled date
func (r *jobRepo) GetAllJobsByProfileId(ctx context.Context, jobProfileID int64) ([]JobWithProfile, error) {
	query := fmt.Sprintf(`
		SELECT %s
		FROM jobs
		WHERE job_profile_id = $1
		ORDER BY scheduled_day DESC, id DESC
	`, jobSelectColumns)

	rows, err := r.db.QueryContext(ctx, query, jobProfileID)
	if err != nil {
		return nil, fmt.Errorf("failed to query jobs by profile id: %w", err)
	}
	defer rows.Close()

	jobs := []JobWithProfile{}
	for rows.Next() {
		res, err := scanJobRow(rows)
		if err != nil {
			return nil, fmt.Errorf("failed to scan job row by profile id: %w", err)
		}
		jobs = append(jobs, res)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterating job rows by profile id: %w", err)
	}

	return jobs, nil
}

// GetAll retrieves all jobs ordered by scheduled date
func (r *jobRepo) GetAll(ctx context.Context) ([]JobWithProfile, error) {
	query := fmt.Sprintf(`
		SELECT %s
		FROM jobs
		ORDER BY scheduled_day ASC
	`, jobSelectColumns)

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("failed to query jobs: %w", err)
	}
	defer rows.Close()

	var jobs []JobWithProfile
	for rows.Next() {
		res, err := scanJobRow(rows)
		if err != nil {
			return nil, fmt.Errorf("failed to scan job row: %w", err)
		}
		jobs = append(jobs, res)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterating job rows: %w", err)
	}

	return jobs, nil
}

// GetByMonthAndYear retrieves all jobs scheduled in a specific month and year
func (r *jobRepo) GetByMonthAndYear(ctx context.Context, month int, year int) ([]JobWithProfile, error) {
	query := fmt.Sprintf(`
		SELECT %s
		FROM jobs
		WHERE EXTRACT(MONTH FROM scheduled_day) = $1
		  AND EXTRACT(YEAR FROM scheduled_day) = $2
		ORDER BY scheduled_day ASC
	`, jobSelectColumns)

	rows, err := r.db.QueryContext(ctx, query, month, year)
	if err != nil {
		return nil, fmt.Errorf("failed to query jobs by month and year: %w", err)
	}
	defer rows.Close()

	var jobs []JobWithProfile
	for rows.Next() {
		res, err := scanJobRow(rows)
		if err != nil {
			return nil, fmt.Errorf("failed to scan job row: %w", err)
		}
		jobs = append(jobs, res)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterating job rows: %w", err)
	}

	return jobs, nil
}

// GetByWeekAndTeam fetches non-draft jobs scheduled for a specific team within an inclusive date range [startDate, endDate]
func (r *jobRepo) GetByWeekAndTeam(ctx context.Context, teamID int64, startDate time.Time, endDate time.Time) ([]JobWithProfile, error) {
	query := fmt.Sprintf(`
		SELECT %s
		FROM jobs
		WHERE team_id = $1
		  AND scheduled_day >= $2
		  AND scheduled_day <= $3
		  AND draft = FALSE
		ORDER BY scheduled_day ASC
	`, jobSelectColumns)

	rows, err := r.db.QueryContext(ctx, query, teamID, startDate, endDate)
	if err != nil {
		return nil, fmt.Errorf("failed to query weekly jobs by team: %w", err)
	}
	defer rows.Close()

	var jobs []JobWithProfile
	for rows.Next() {
		res, err := scanJobRow(rows)
		if err != nil {
			return nil, fmt.Errorf("failed to scan weekly job row: %w", err)
		}
		jobs = append(jobs, res)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterating job rows: %w", err)
	}

	return jobs, nil
}

func (r *jobRepo) GetNamesByDateRange(ctx context.Context, startDate time.Time, endDate time.Time) ([]WeeklyJobItem, error) {
	query := `
		SELECT
			id,
			team_id,
			name,
			scheduled_day,
			start_time,
			end_time,
			completed_notes,
			completion_images
		FROM jobs
		WHERE scheduled_day >= $1
		  AND scheduled_day <= $2
		  AND draft = FALSE
		ORDER BY scheduled_day ASC, id ASC
	`

	rows, err := r.db.QueryContext(ctx, query, startDate, endDate)
	if err != nil {
		return nil, fmt.Errorf("failed to query job names by date range: %w", err)
	}
	defer rows.Close()

	var jobs []WeeklyJobItem
	for rows.Next() {
		var item WeeklyJobItem
		if err := rows.Scan(
			&item.ID,
			&item.TeamID,
			&item.Name,
			&item.ScheduledDay,
			&item.StartTime,
			&item.EndTime,
			&item.CompletedNotes,
			pq.Array(&item.CompletionImages),
		); err != nil {
			return nil, fmt.Errorf("failed to scan weekly job item: %w", err)
		}
		if item.CompletionImages == nil {
			item.CompletionImages = []string{}
		}
		jobs = append(jobs, item)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterating weekly job items: %w", err)
	}

	return jobs, nil
}

// GetWeeklyNonDraftPayoutSum returns the total job_payout sum for non-draft jobs within [startDate, endDate]
func (r *jobRepo) GetWeeklyNonDraftPayoutSum(
	ctx context.Context,
	startDate time.Time,
	endDate time.Time,
) (float64, error) {
	query := `
		SELECT COALESCE(SUM(job_payout), 0)::float8
		FROM jobs
		WHERE scheduled_day >= $1
		  AND scheduled_day <= $2
		  AND draft = FALSE
	`

	var total float64
	if err := r.db.QueryRowContext(ctx, query, startDate, endDate).Scan(&total); err != nil {
		return 0, fmt.Errorf("failed to sum weekly non-draft job payouts: %w", err)
	}

	return total, nil
}

// GetWeeklyHoursWorkedByTeam returns total hours worked for non-draft completed jobs
// assigned to teamID within [startDate, endDate].
func (r *jobRepo) GetWeeklyHoursWorkedByTeam(
	ctx context.Context,
	teamID int64,
	startDate time.Time,
	endDate time.Time,
) (float64, error) {
	query := `
		SELECT COALESCE(
			SUM(EXTRACT(EPOCH FROM (end_time - start_time)) / 3600.0),
			0
		)::float8
		FROM jobs
		WHERE scheduled_day >= $1
		  AND scheduled_day <= $2
		  AND draft = FALSE
		  AND team_id = $3
		  AND start_time IS NOT NULL
		  AND end_time IS NOT NULL
	`

	var totalHours float64
	if err := r.db.QueryRowContext(ctx, query, startDate, endDate, teamID).Scan(&totalHours); err != nil {
		return 0, fmt.Errorf("failed to sum weekly hours worked for team %d: %w", teamID, err)
	}

	return totalHours, nil
}

// Update modifies an existing job record by ID
func (r *jobRepo) Update(ctx context.Context, job *model.Job) error {
	if len(job.ServicesRequested) == 0 {
		job.ServicesRequested = []byte("{}")
	}

	query := `
		UPDATE jobs
		SET team_id = $1,
		    name = $2,
		    email = $3,
		    phone_number = $4,
		    address = $5,
		    job_payout = $6,
		    scheduled_day = $7,
		    start_time = $8,
		    end_time = $9,
		    notes = $10,
		    customer_submitted_notes = $11,
		    completed_notes = $12,
		    completion_images = $13,
		    services_requested = $14,
		    draft = $15
		WHERE id = $16
	`
	result, err := r.db.ExecContext(
		ctx,
		query,
		job.TeamID,
		job.Name,
		job.Email,
		job.PhoneNumber,
		job.Address,
		job.JobPayout,
		job.ScheduledDay,
		job.StartTime,
		job.EndTime,
		job.Notes,
		job.CustomerSubmittedNotes,
		job.CompletedNotes,
		pq.Array(job.CompletionImages),
		job.ServicesRequested,
		job.Draft,
		job.ID,
	)
	if err != nil {
		return fmt.Errorf("failed to update job: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("failed to check rows affected: %w", err)
	}

	if rowsAffected == 0 {
		return fmt.Errorf("job not found for update")
	}

	return nil
}

// UpdateCompletionDetails updates start_time, end_time, and completed_notes for a job
func (r *jobRepo) UpdateCompletionDetails(
	ctx context.Context,
	id int64,
	startTime *time.Time,
	endTime *time.Time,
	completedNotes *string,
) error {
	query := `
		UPDATE jobs
		SET start_time = $1,
		    end_time = $2,
		    completed_notes = $3
		WHERE id = $4
	`
	result, err := r.db.ExecContext(ctx, query, startTime, endTime, completedNotes, id)
	if err != nil {
		return fmt.Errorf("failed to update job completion details: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("failed to check rows affected: %w", err)
	}

	if rowsAffected == 0 {
		return fmt.Errorf("job not found for completion details update")
	}

	return nil
}

// GetWeeklyCountsByTeam returns counts of completed and remaining non-draft jobs
// for a specific team within the inclusive date range [startDate, endDate].
func (r *jobRepo) GetWeeklyCountsByTeam(
	ctx context.Context,
	teamID int64,
	startDate time.Time,
	endDate time.Time,
) (WeeklyJobCompletionCounts, error) {
	query := `
		SELECT
			COALESCE(COUNT(*) FILTER (WHERE end_time IS NOT NULL), 0)::int AS completed,
			COALESCE(COUNT(*) FILTER (WHERE end_time IS NULL), 0)::int AS remaining
		FROM jobs
		WHERE team_id = $1
		  AND scheduled_day >= $2
		  AND scheduled_day <= $3
		  AND draft = FALSE
	`

	var counts WeeklyJobCompletionCounts
	if err := r.db.QueryRowContext(ctx, query, teamID, startDate, endDate).Scan(
		&counts.Completed,
		&counts.Remaining,
	); err != nil {
		return WeeklyJobCompletionCounts{}, fmt.Errorf("failed to get weekly job counts by team: %w", err)
	}

	return counts, nil
}

// UpdateSchedule updates scheduled_day, notes, and services_requested without altering time tracking fields
func (r *jobRepo) UpdateSchedule(
	ctx context.Context,
	id int64,
	scheduledDay time.Time,
	notes *string,
	servicesRequested json.RawMessage,
) error {
	if len(servicesRequested) == 0 {
		servicesRequested = []byte("{}")
	}

	query := `
		UPDATE jobs
		SET scheduled_day = $1,
		    notes = $2,
		    services_requested = $3
		WHERE id = $4
	`
	result, err := r.db.ExecContext(ctx, query, scheduledDay, notes, servicesRequested, id)
	if err != nil {
		return fmt.Errorf("failed to update job schedule: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("failed to check rows affected: %w", err)
	}

	if rowsAffected == 0 {
		return fmt.Errorf("job not found for schedule update")
	}

	return nil
}

// SetStartTime sets start_time and clears end_time to mark a job as started
func (r *jobRepo) SetStartTime(ctx context.Context, id int64, startTime time.Time) error {
	query := `
		UPDATE jobs
		SET start_time = $1,
		    end_time = NULL
		WHERE id = $2
	`
	result, err := r.db.ExecContext(ctx, query, startTime, id)
	if err != nil {
		return fmt.Errorf("failed to set job start time: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("failed to check rows affected: %w", err)
	}

	if rowsAffected == 0 {
		return fmt.Errorf("job not found for start time update")
	}

	return nil
}

// SetEndTime sets end_time (and optional completed_notes and completion_images) to mark a job as completed
func (r *jobRepo) SetEndTime(
	ctx context.Context,
	id int64,
	endTime time.Time,
	completedNotes *string,
	completionImages []string,
) error {
	if completionImages == nil {
		completionImages = []string{}
	}

	query := `
		UPDATE jobs
		SET start_time = COALESCE(start_time, $1),
		    end_time = $1,
		    completed_notes = $2,
		    completion_images = $3
		WHERE id = $4
	`
	result, err := r.db.ExecContext(ctx, query, endTime, completedNotes, pq.Array(completionImages), id)
	if err != nil {
		return fmt.Errorf("failed to set job end time: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("failed to check rows affected: %w", err)
	}

	if rowsAffected == 0 {
		return fmt.Errorf("job not found for end time update")
	}

	return nil
}

// SetDraft marks a job as a draft by setting draft = TRUE
func (r *jobRepo) UnSetDraft(ctx context.Context, id int64) error {
	query := `
		UPDATE jobs
		SET draft = FALSE
		WHERE id = $1
	`
	result, err := r.db.ExecContext(ctx, query, id)
	if err != nil {
		return fmt.Errorf("failed to set job draft: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("failed to check rows affected: %w", err)
	}

	if rowsAffected == 0 {
		return fmt.Errorf("job not found for draft update")
	}

	return nil
}

// Delete removes a job record by its ID
func (r *jobRepo) Delete(ctx context.Context, id int64) error {
	query := `DELETE FROM jobs WHERE id = $1`
	result, err := r.db.ExecContext(ctx, query, id)
	if err != nil {
		return fmt.Errorf("failed to delete job: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("failed to check rows affected: %w", err)
	}

	if rowsAffected == 0 {
		return fmt.Errorf("job not found for deletion")
	}

	return nil
}
