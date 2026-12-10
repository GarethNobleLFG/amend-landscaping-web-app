package repository

import (
	"context"
	"database/sql"
	"fmt"
	"time"
)

type TeamJobCount struct {
	TeamID    *int64 `json:"team_id" db:"team_id"`
	TeamName  string `json:"team_name" db:"team_name"`
	TeamColor string `json:"team_color" db:"team_color"`
	Count     int    `json:"count" db:"count"`
}

type WeeklyJobStatusSummary struct {
	CompletedTotal  int            `json:"completed_total"`
	RemainingTotal  int            `json:"remaining_total"`
	CompletedByTeam []TeamJobCount `json:"completed_by_team"`
	RemainingByTeam []TeamJobCount `json:"remaining_by_team"`
}

type TeamHoursWorked struct {
	TeamID    *int64  `json:"team_id" db:"team_id"`
	TeamName  string  `json:"team_name" db:"team_name"`
	TeamColor string  `json:"team_color" db:"team_color"`
	Hours     float64 `json:"hours" db:"hours"`
	JobCount  int     `json:"job_count" db:"job_count"`
}

type AdminDashboardRepository interface {
	GetWeeklyJobStatusSummary(ctx context.Context, startDate, endDate time.Time, teamID *int64) (*WeeklyJobStatusSummary, error)
	GetWeeklyTeamHours(ctx context.Context, startDate, endDate time.Time, teamID *int64) ([]TeamHoursWorked, error)
}

type adminDashboardRepo struct {
	db *sql.DB
}

func NewAdminDashboardRepository(db *sql.DB) AdminDashboardRepository {
	return &adminDashboardRepo{db: db}
}

func (r *adminDashboardRepo) GetWeeklyJobStatusSummary(
	ctx context.Context,
	startDate time.Time,
	endDate time.Time,
	teamID *int64,
) (*WeeklyJobStatusSummary, error) {
	query := `
		SELECT
			j.team_id,
			COALESCE(t.name, 'Unassigned') AS team_name,
			COALESCE(t.team_color, '#64748b') AS team_color,
			COUNT(*) FILTER (WHERE j.end_time IS NOT NULL)::int AS completed_count,
			COUNT(*) FILTER (WHERE j.end_time IS NULL)::int AS remaining_count
		FROM jobs j
		LEFT JOIN teams t ON t.id = j.team_id
		WHERE j.scheduled_day >= $1
		  AND j.scheduled_day <= $2
		  AND j.draft = FALSE
		  AND ($3::bigint IS NULL OR j.team_id = $3)
		GROUP BY j.team_id, t.name, t.team_color
		ORDER BY team_name ASC NULLS LAST
	`

	rows, err := r.db.QueryContext(ctx, query, startDate, endDate, teamID)
	if err != nil {
		return nil, fmt.Errorf("failed to query weekly job status summary: %w", err)
	}
	defer rows.Close()

	summary := &WeeklyJobStatusSummary{
		CompletedByTeam: make([]TeamJobCount, 0),
		RemainingByTeam: make([]TeamJobCount, 0),
	}

	for rows.Next() {
		var (
			rowTeamID    sql.NullInt64
			teamName     string
			teamColor    string
			completedCnt int
			remainingCnt int
		)

		if err := rows.Scan(&rowTeamID, &teamName, &teamColor, &completedCnt, &remainingCnt); err != nil {
			return nil, fmt.Errorf("failed to scan weekly job status row: %w", err)
		}

		var tidPtr *int64
		if rowTeamID.Valid {
			v := rowTeamID.Int64
			tidPtr = &v
		}

		summary.CompletedTotal += completedCnt
		summary.RemainingTotal += remainingCnt

		summary.CompletedByTeam = append(summary.CompletedByTeam, TeamJobCount{
			TeamID:    tidPtr,
			TeamName:  teamName,
			TeamColor: teamColor,
			Count:     completedCnt,
		})

		summary.RemainingByTeam = append(summary.RemainingByTeam, TeamJobCount{
			TeamID:    tidPtr,
			TeamName:  teamName,
			TeamColor: teamColor,
			Count:     remainingCnt,
		})
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterating weekly job status rows: %w", err)
	}

	return summary, nil
}

func (r *adminDashboardRepo) GetWeeklyTeamHours(
	ctx context.Context,
	startDate time.Time,
	endDate time.Time,
	teamID *int64,
) ([]TeamHoursWorked, error) {
	query := `
		SELECT
			j.team_id,
			COALESCE(t.name, 'Unassigned') AS team_name,
			COALESCE(t.team_color, '#64748b') AS team_color,
			COALESCE(
				SUM(
					CASE
						WHEN j.start_time IS NOT NULL THEN
							GREATEST(
								0,
								EXTRACT(EPOCH FROM (COALESCE(j.end_time, NOW()) - j.start_time)) / 3600.0
							)
						ELSE 0
					END
				),
				0
			)::double precision AS total_hours,
			COUNT(*)::int AS job_count
		FROM jobs j
		LEFT JOIN teams t ON t.id = j.team_id
		WHERE j.scheduled_day >= $1
		  AND j.scheduled_day <= $2
		  AND j.draft = FALSE
		  AND ($3::bigint IS NULL OR j.team_id = $3)
		GROUP BY j.team_id, t.name, t.team_color
		ORDER BY team_name ASC NULLS LAST
	`

	rows, err := r.db.QueryContext(ctx, query, startDate, endDate, teamID)
	if err != nil {
		return nil, fmt.Errorf("failed to query weekly team hours: %w", err)
	}
	defer rows.Close()

	results := make([]TeamHoursWorked, 0)
	for rows.Next() {
		var (
			rowTeamID sql.NullInt64
			teamName  string
			teamColor string
			hours     float64
			jobCount  int
		)

		if err := rows.Scan(&rowTeamID, &teamName, &teamColor, &hours, &jobCount); err != nil {
			return nil, fmt.Errorf("failed to scan weekly team hours row: %w", err)
		}

		var tidPtr *int64
		if rowTeamID.Valid {
			v := rowTeamID.Int64
			tidPtr = &v
		}

		results = append(results, TeamHoursWorked{
			TeamID:    tidPtr,
			TeamName:  teamName,
			TeamColor: teamColor,
			Hours:     hours,
			JobCount:  jobCount,
		})
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterating weekly team hours rows: %w", err)
	}

	return results, nil
}
