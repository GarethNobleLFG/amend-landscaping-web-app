package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"cerm-api/internal/dto"
	"cerm-api/internal/enums"
	"cerm-api/internal/model"
)

type JobProfileRepository interface {
	Create(ctx context.Context, profile *model.JobProfile) error
	GetByID(ctx context.Context, id int64) (*model.JobProfile, error)
	IntakeApprovalUpdate(ctx context.Context, id int64, profile *model.JobProfile) error
	UpdateInProfileManagement(ctx context.Context, id int64, profile *model.JobProfile) error
	GetAllApprovedWithLatestJob(
		ctx context.Context,
		query dto.ApprovedJobProfilesQuery,
	) ([]JobProfileWithLastJob, int, error)
	CountApprovedAndActive(ctx context.Context) (int, error)
	GetUnapproved(ctx context.Context) ([]model.JobProfile, error)
	SearchApprovedByNameWithLatestJob(
		ctx context.Context,
		nameQuery string,
		isCommercial bool,
		limit int,
		offset int,
	) ([]JobProfileWithLastJob, int, error)
	SearchApprovedByName(
		ctx context.Context,
		nameQuery string,
		limit int,
		offset int,
	) ([]model.JobProfile, int, error)
	Delete(ctx context.Context, id int64) error
}

type postgresJobProfileRepo struct {
	db *sql.DB
}

type JobProfileWithLastJob struct {
	Profile          model.JobProfile
	LastScheduledDay *time.Time
}

func NewJobProfileRepository(db *sql.DB) JobProfileRepository {
	return &postgresJobProfileRepo{db: db}
}

func (r *postgresJobProfileRepo) Create(ctx context.Context, profile *model.JobProfile) error {
	if len(profile.ServicesRequested) == 0 {
		profile.ServicesRequested = []byte("{}")
	}

	query := `
        INSERT INTO job_profiles (
            name, email, phone_number, address, city, state, zip,
            services_requested, scheduled_date, description, active, approved,
            is_commercial, is_seen, referral_info, schedule, admin_notes, job_payout
        ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18
        ) RETURNING id, created_at, updated_at`

	err := r.db.QueryRowContext(
		ctx, query,
		profile.Name, profile.Email, profile.PhoneNumber, profile.Address,
		profile.City, profile.State, profile.Zip, profile.ServicesRequested,
		profile.ScheduledDate, profile.Description, profile.Active, profile.Approved,
		profile.IsCommercial, profile.IsSeen, profile.ReferralInfo,
		profile.Schedule, profile.AdminNotes, profile.JobPayout,
	).Scan(&profile.ID, &profile.CreatedAt, &profile.UpdatedAt)

	if err != nil {
		return fmt.Errorf("failed to create job profile: %w", err)
	}
	return nil
}

func (r *postgresJobProfileRepo) IntakeApprovalUpdate(
	ctx context.Context,
	id int64,
	profile *model.JobProfile,
) error {
	services := profile.ServicesRequested
	if len(services) == 0 {
		services = []byte("{}")
	}

	query := `
        UPDATE job_profiles SET
            name = $1,
            address = $2,
            city = $3,
            state = $4,
            zip = $5,
            schedule = $6,
            job_payout = $7,
            services_requested = $8,
            admin_notes = $9,
            approved = true,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $10`

	res, err := r.db.ExecContext(
		ctx, query,
		profile.Name,
		profile.Address,
		profile.City,
		profile.State,
		profile.Zip,
		profile.Schedule,
		profile.JobPayout,
		services,
		profile.AdminNotes,
		id,
	)
	if err != nil {
		return fmt.Errorf("failed intake approval update for job profile: %w", err)
	}

	rows, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}

	profile.Approved = true
	return nil
}

func (r *postgresJobProfileRepo) UpdateInProfileManagement(
	ctx context.Context,
	id int64,
	profile *model.JobProfile,
) error {
	services := profile.ServicesRequested
	if len(services) == 0 {
		services = []byte("{}")
	}

	query := `
        UPDATE job_profiles SET
            name = $1,
            phone_number = $2,
            email = $3,
            address = $4,
            city = $5,
            state = $6,
            zip = $7,
            schedule = $8,
            job_payout = $9,
            services_requested = $10,
            admin_notes = $11,
            is_commercial = $12,
            active = $13,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $14`

	res, err := r.db.ExecContext(
		ctx, query,
		profile.Name,
		profile.PhoneNumber,
		profile.Email,
		profile.Address,
		profile.City,
		profile.State,
		profile.Zip,
		profile.Schedule,
		profile.JobPayout,
		services,
		profile.AdminNotes,
		profile.IsCommercial,
		profile.Active,
		id,
	)
	if err != nil {
		return fmt.Errorf("failed profile management update for job profile: %w", err)
	}

	rows, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (r *postgresJobProfileRepo) GetByID(ctx context.Context, id int64) (*model.JobProfile, error) {
	query := `
        SELECT id, name, email, phone_number, address, city, state, zip,
               services_requested, scheduled_date, description, approved, active,
               is_commercial, is_seen, referral_info, schedule, admin_notes, job_payout,
               created_at, updated_at
        FROM job_profiles
        WHERE id = $1`

	var p model.JobProfile
	err := r.db.QueryRowContext(ctx, query, id).Scan(
		&p.ID, &p.Name, &p.Email, &p.PhoneNumber, &p.Address, &p.City,
		&p.State, &p.Zip, &p.ServicesRequested, &p.ScheduledDate,
		&p.Description, &p.Approved, &p.Active, &p.IsCommercial, &p.IsSeen,
		&p.ReferralInfo, &p.Schedule, &p.AdminNotes, &p.JobPayout,
		&p.CreatedAt, &p.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, sql.ErrNoRows
		}
		return nil, fmt.Errorf("failed to get job profile by id: %w", err)
	}

	return &p, nil
}

func approvedProfilesOrderBy(q dto.ApprovedJobProfilesQuery) string {
	const activeFirst = "CASE WHEN COALESCE(jp.active, true) THEN 0 ELSE 1 END ASC"

	switch q.SortBy {
	case enums.SortByLastServiced:
		if q.SortOrder == enums.SortOrderAsc {
			return activeFirst + ", lj.scheduled_day ASC NULLS LAST, LOWER(jp.name) ASC, jp.id ASC"
		}
		return activeFirst + ", lj.scheduled_day DESC NULLS LAST, LOWER(jp.name) ASC, jp.id ASC"
	default:
		if q.SortOrder == enums.SortOrderDesc {
			return activeFirst + ", LOWER(jp.name) DESC, jp.id DESC"
		}
		return activeFirst + ", LOWER(jp.name) ASC, jp.id ASC"
	}
}

func (r *postgresJobProfileRepo) GetAllApprovedWithLatestJob(
	ctx context.Context,
	query dto.ApprovedJobProfilesQuery,
) ([]JobProfileWithLastJob, int, error) {
	orderBy := approvedProfilesOrderBy(query)

	sqlQuery := fmt.Sprintf(`
        WITH latest_jobs AS (
            SELECT DISTINCT ON (job_profile_id)
                   job_profile_id,
                   scheduled_day
            FROM jobs
            WHERE COALESCE(draft, false) = false
            ORDER BY job_profile_id, id DESC
        )
        SELECT jp.id, jp.name, jp.email, jp.phone_number, jp.address, jp.city,
               jp.state, jp.zip, jp.services_requested, jp.scheduled_date,
               jp.description, jp.approved, jp.active, jp.is_commercial,
               jp.is_seen, jp.referral_info, jp.schedule, jp.admin_notes,
               jp.job_payout, jp.created_at, jp.updated_at,
               lj.scheduled_day AS last_scheduled_day,
               COUNT(*) OVER() AS total_count
        FROM job_profiles jp
        LEFT JOIN latest_jobs lj ON lj.job_profile_id = jp.id
        WHERE jp.approved = true
        ORDER BY %s
        LIMIT $1 OFFSET $2`, orderBy)

	rows, err := r.db.QueryContext(ctx, sqlQuery, query.Limit, query.Offset)
	if err != nil {
		return nil, 0, fmt.Errorf("failed to fetch approved job profiles with latest job: %w", err)
	}
	defer rows.Close()

	results := make([]JobProfileWithLastJob, 0)
	var totalCount int

	for rows.Next() {
		var item JobProfileWithLastJob
		var lastScheduled sql.NullTime

		err := rows.Scan(
			&item.Profile.ID,
			&item.Profile.Name,
			&item.Profile.Email,
			&item.Profile.PhoneNumber,
			&item.Profile.Address,
			&item.Profile.City,
			&item.Profile.State,
			&item.Profile.Zip,
			&item.Profile.ServicesRequested,
			&item.Profile.ScheduledDate,
			&item.Profile.Description,
			&item.Profile.Approved,
			&item.Profile.Active,
			&item.Profile.IsCommercial,
			&item.Profile.IsSeen,
			&item.Profile.ReferralInfo,
			&item.Profile.Schedule,
			&item.Profile.AdminNotes,
			&item.Profile.JobPayout,
			&item.Profile.CreatedAt,
			&item.Profile.UpdatedAt,
			&lastScheduled,
			&totalCount,
		)
		if err != nil {
			return nil, 0, fmt.Errorf("failed to scan job profile with latest job: %w", err)
		}

		if lastScheduled.Valid {
			t := lastScheduled.Time
			item.LastScheduledDay = &t
		}

		results = append(results, item)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("error iterating job profile rows: %w", err)
	}

	return results, totalCount, nil
}

func (r *postgresJobProfileRepo) CountApprovedAndActive(ctx context.Context) (int, error) {
	query := `
		SELECT COUNT(*)
		FROM job_profiles
		WHERE approved = true
		  AND active = true`

	var count int
	err := r.db.QueryRowContext(ctx, query).Scan(&count)
	if err != nil {
		return 0, fmt.Errorf("failed to count approved and active job profiles: %w", err)
	}

	return count, nil
}

func (r *postgresJobProfileRepo) GetUnapproved(ctx context.Context) ([]model.JobProfile, error) {
	query := `
        SELECT id, name, email, phone_number, address, city, state, zip,
               services_requested, scheduled_date, description, approved,
               is_commercial, is_seen, referral_info, schedule, admin_notes, job_payout,
               created_at, updated_at
        FROM job_profiles
        WHERE approved = false
        ORDER BY created_at DESC`

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch unapproved job profiles: %w", err)
	}
	defer rows.Close()

	profiles := []model.JobProfile{}
	for rows.Next() {
		var p model.JobProfile
		err := rows.Scan(
			&p.ID, &p.Name, &p.Email, &p.PhoneNumber, &p.Address, &p.City,
			&p.State, &p.Zip, &p.ServicesRequested, &p.ScheduledDate,
			&p.Description, &p.Approved, &p.IsCommercial, &p.IsSeen,
			&p.ReferralInfo, &p.Schedule, &p.AdminNotes, &p.JobPayout,
			&p.CreatedAt, &p.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan unapproved job profile row: %w", err)
		}
		profiles = append(profiles, p)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error iterating unapproved job profile rows: %w", err)
	}

	return profiles, nil
}

func (r *postgresJobProfileRepo) SearchApprovedByNameWithLatestJob(
	ctx context.Context,
	nameQuery string,
	isCommercial bool,
	limit int,
	offset int,
) ([]JobProfileWithLastJob, int, error) {
	pattern := "%" + nameQuery + "%"

	query := `
		WITH latest_jobs AS (
			SELECT DISTINCT ON (job_profile_id)
			       job_profile_id,
			       scheduled_day
			FROM jobs
			WHERE COALESCE(draft, false) = false
			ORDER BY job_profile_id, id DESC
		)
		SELECT jp.id, jp.name, jp.email, jp.phone_number, jp.address, jp.city,
		       jp.state, jp.zip, jp.services_requested, jp.scheduled_date,
		       jp.description, jp.approved, jp.active, jp.is_commercial,
		       jp.is_seen, jp.referral_info, jp.schedule, jp.admin_notes,
		       jp.job_payout, jp.created_at, jp.updated_at,
		       lj.scheduled_day AS last_scheduled_day,
		       COUNT(*) OVER() AS total_count
		FROM job_profiles jp
		LEFT JOIN latest_jobs lj ON lj.job_profile_id = jp.id
		WHERE jp.approved = true
		  AND jp.is_commercial = $1
		  AND jp.name ILIKE $2
		ORDER BY jp.created_at DESC, jp.id DESC
		LIMIT $3 OFFSET $4`

	rows, err := r.db.QueryContext(ctx, query, isCommercial, pattern, limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("search approved profiles with latest job: %w", err)
	}
	defer rows.Close()

	var results []JobProfileWithLastJob
	var totalCount int

	for rows.Next() {
		var item JobProfileWithLastJob
		if err := rows.Scan(
			&item.Profile.ID, &item.Profile.Name, &item.Profile.Email, &item.Profile.PhoneNumber,
			&item.Profile.Address, &item.Profile.City, &item.Profile.State, &item.Profile.Zip,
			&item.Profile.ServicesRequested, &item.Profile.ScheduledDate, &item.Profile.Description,
			&item.Profile.Approved, &item.Profile.Active, &item.Profile.IsCommercial,
			&item.Profile.IsSeen, &item.Profile.ReferralInfo, &item.Profile.Schedule,
			&item.Profile.AdminNotes, &item.Profile.JobPayout, &item.Profile.CreatedAt,
			&item.Profile.UpdatedAt, &item.LastScheduledDay, &totalCount,
		); err != nil {
			return nil, 0, fmt.Errorf("scan searched job profile: %w", err)
		}
		results = append(results, item)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("iterate searched job profile rows: %w", err)
	}

	return results, totalCount, nil
}

func (r *postgresJobProfileRepo) SearchApprovedByName(
	ctx context.Context,
	nameQuery string,
	limit int,
	offset int,
) ([]model.JobProfile, int, error) {
	escaped := strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(nameQuery)
	pattern := "%" + escaped + "%"

	query := `
		SELECT id, name, email, phone_number, address, city, state, zip,
		       services_requested, scheduled_date, description, approved, active,
		       is_commercial, is_seen, referral_info, schedule, admin_notes, job_payout,
		       created_at, updated_at,
		       COUNT(*) OVER() AS total_count
		FROM job_profiles
		WHERE approved = true
		  AND active = true
		  AND name ILIKE $1 ESCAPE '\'
		ORDER BY created_at DESC, id DESC
		LIMIT $2 OFFSET $3`

	rows, err := r.db.QueryContext(ctx, query, pattern, limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("search approved profiles by name: %w", err)
	}
	defer rows.Close()

	profiles := make([]model.JobProfile, 0)
	var totalCount int

	for rows.Next() {
		var p model.JobProfile
		if err := rows.Scan(
			&p.ID, &p.Name, &p.Email, &p.PhoneNumber, &p.Address, &p.City,
			&p.State, &p.Zip, &p.ServicesRequested, &p.ScheduledDate,
			&p.Description, &p.Approved, &p.Active, &p.IsCommercial, &p.IsSeen,
			&p.ReferralInfo, &p.Schedule, &p.AdminNotes, &p.JobPayout,
			&p.CreatedAt, &p.UpdatedAt,
			&totalCount,
		); err != nil {
			return nil, 0, fmt.Errorf("scan searched job profile: %w", err)
		}
		profiles = append(profiles, p)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("iterate searched job profile rows: %w", err)
	}

	return profiles, totalCount, nil
}

func (r *postgresJobProfileRepo) Delete(ctx context.Context, id int64) error {
	query := `DELETE FROM job_profiles WHERE id = $1`

	res, err := r.db.ExecContext(ctx, query, id)
	if err != nil {
		return fmt.Errorf("failed to delete job profile: %w", err)
	}

	rows, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}
	return nil
}
