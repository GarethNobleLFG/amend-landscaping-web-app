package handler

import (
	"encoding/json"
	"strconv"
	"strings"
	"time"

	"cerm-api/internal/enums"
	"cerm-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

type JobHandler struct {
	service service.JobService
}

func NewJobHandler(svc service.JobService) *JobHandler {
	return &JobHandler{service: svc}
}

type createJobRequest struct {
	JobProfileID      int64                `json:"job_profile_id" form:"job_profile_id"`
	TeamID            *int64               `json:"team_id" form:"team_id"`
	JobPayout         *float64             `json:"job_payout" form:"job_payout"`
	ScheduledDay      string               `json:"scheduled_day" form:"scheduled_day"` // Expected format: "YYYY-MM-DD"
	Notes             *string              `json:"notes" form:"notes"`
	ServicesRequested json.RawMessage      `json:"services_requested" form:"services_requested"`
	Draft             bool                 `json:"draft" form:"draft"`
	RepeatInterval    enums.RepeatInterval `json:"repeat_interval" form:"repeat_interval"` // "", "weekly", or "monthly"
	RepeatOccurrences int                  `json:"repeat_occurrences" form:"repeat_occurrences"`
}

type updateJobRequest struct {
	TeamID                 *int64          `json:"team_id" form:"team_id"`
	Name                   *string         `json:"name" form:"name"`
	Email                  *string         `json:"email" form:"email"`
	PhoneNumber            *string         `json:"phone_number" form:"phone_number"`
	Address                *string         `json:"address" form:"address"`
	JobPayout              *float64        `json:"job_payout" form:"job_payout"`
	ScheduledDay           string          `json:"scheduled_day" form:"scheduled_day"` // Expected format: "YYYY-MM-DD"
	StartTime              *string         `json:"start_time" form:"start_time"`       // Expected format: RFC3339
	EndTime                *string         `json:"end_time" form:"end_time"`           // Expected format: RFC3339
	Notes                  *string         `json:"notes" form:"notes"`
	CustomerSubmittedNotes *string         `json:"customer_submitted_notes" form:"customer_submitted_notes"`
	CompletedNotes         *string         `json:"completed_notes" form:"completed_notes"`
	ServicesRequested      json.RawMessage `json:"services_requested" form:"services_requested"`
	Draft                  bool            `json:"draft" form:"draft"`
}

type updateJobScheduleRequest struct {
	ScheduledDay      string          `json:"scheduled_day" form:"scheduled_day"` // Expected format: "YYYY-MM-DD"
	Notes             *string         `json:"notes" form:"notes"`
	ServicesRequested json.RawMessage `json:"services_requested" form:"services_requested"`
}

type setStartTimeRequest struct {
	StartTime *string `json:"start_time" form:"start_time"` // Expected format: RFC3339
}

type setEndTimeRequest struct {
	EndTime        *string `json:"end_time" form:"end_time"` // Expected format: RFC3339
	CompletedNotes *string `json:"completed_notes" form:"completed_notes"`
}

type updateCompletionDetailsRequest struct {
	StartTime      *string `json:"start_time" form:"start_time"`           // Expected format: RFC3339 (empty/null clears)
	EndTime        *string `json:"end_time" form:"end_time"`               // Expected format: RFC3339 (empty/null clears)
	CompletedNotes *string `json:"completed_notes" form:"completed_notes"` // Empty/null clears
}

// POST /api/jobs
func (h *JobHandler) Create(c *fiber.Ctx) error {
	var req createJobRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
	}

	if req.JobProfileID <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Job profile ID is required"})
	}

	if req.ScheduledDay == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Scheduled day is required"})
	}

	scheduledDay, err := time.Parse("2006-01-02", req.ScheduledDay)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid date format. Use YYYY-MM-DD"})
	}

	repeatInterval := enums.RepeatInterval(strings.ToLower(strings.TrimSpace(string(req.RepeatInterval))))
	if repeatInterval != "" && repeatInterval != enums.RepeatNone &&
		repeatInterval != enums.RepeatWeekly && repeatInterval != enums.RepeatBiweekly &&
		repeatInterval != enums.RepeatMonthly {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid repeat interval"})
	}

	if req.RepeatOccurrences < 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Repeat occurrences cannot be negative"})
	} else if req.RepeatOccurrences > 52 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Repeat occurrences cannot be greater than 52"})
	}

	ids, err := h.service.CreateJob(
		c.UserContext(),
		req.JobProfileID,
		req.TeamID,
		req.JobPayout,
		scheduledDay,
		req.Notes,
		req.ServicesRequested,
		req.Draft,
		repeatInterval,
		req.RepeatOccurrences,
	)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	var firstID int64
	if len(ids) > 0 {
		firstID = ids[0]
	}

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"id":      firstID,
		"ids":     ids,
		"message": "Job successfully created",
	})
}

// GET /api/jobs
func (h *JobHandler) GetAll(c *fiber.Ctx) error {
	jobs, err := h.service.GetAllJobs(c.UserContext())
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(jobs)
}

// GET /api/jobs/month?month=X&year=Y
func (h *JobHandler) GetByMonthAndYear(c *fiber.Ctx) error {
	monthStr := c.Query("month")
	yearStr := c.Query("year")

	if monthStr == "" || yearStr == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Query parameters 'month' and 'year' are required"})
	}

	month, err := strconv.Atoi(monthStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid month format"})
	}

	year, err := strconv.Atoi(yearStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid year format"})
	}

	jobs, err := h.service.GetByMonthAndYear(c.UserContext(), month, year)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(jobs)
}

// GET /api/jobs/:id
func (h *JobHandler) GetByID(c *fiber.Ctx) error {
	idParam := c.Params("id")
	id, err := strconv.ParseInt(idParam, 10, 64)
	if err != nil || id <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid job ID"})
	}

	job, err := h.service.GetJobByID(c.UserContext(), id)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(job)
}

// GET /api/jobs/team/week?start=YYYY-MM-DD&end=YYYY-MM-DD
func (h *JobHandler) GetByWeekAndTeam(c *fiber.Ctx) error {
	startStr := c.Query("start")
	endStr := c.Query("end")

	if startStr == "" || endStr == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Query parameters 'start' and 'end' are required"})
	}

	startDate, err := time.Parse("2006-01-02", startStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid start date format. Use YYYY-MM-DD"})
	}

	endDate, err := time.Parse("2006-01-02", endStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid end date format. Use YYYY-MM-DD"})
	}

	userTeamID, ok := c.Locals("teamID").(*int64)
	if !ok || userTeamID == nil {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "Team ID is missing from user session"})
	}

	jobs, err := h.service.GetByWeekAndTeam(c.UserContext(), *userTeamID, startDate, endDate)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(jobs)
}

func (h *JobHandler) GetCurrentWeekJobs(c *fiber.Ctx) error {
	jobs, err := h.service.GetCurrentWeekJobs(c.UserContext())
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(jobs)
}

// PUT /api/jobs/:id
func (h *JobHandler) Update(c *fiber.Ctx) error {
	idParam := c.Params("id")
	id, err := strconv.ParseInt(idParam, 10, 64)
	if err != nil || id <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid job ID"})
	}

	var req updateJobRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
	}

	if req.ScheduledDay == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Scheduled day is required"})
	}

	scheduledDay, err := time.Parse("2006-01-02", req.ScheduledDay)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid date format. Use YYYY-MM-DD"})
	}

	var startTime *time.Time
	if req.StartTime != nil && *req.StartTime != "" {
		parsedStart, err := time.Parse(time.RFC3339, *req.StartTime)
		if err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid start time format. Use RFC3339"})
		}
		startTime = &parsedStart
	}

	var endTime *time.Time
	if req.EndTime != nil && *req.EndTime != "" {
		parsedEnd, err := time.Parse(time.RFC3339, *req.EndTime)
		if err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid end time format. Use RFC3339"})
		}
		endTime = &parsedEnd
	}

	err = h.service.UpdateJob(
		c.UserContext(),
		id,
		req.TeamID,
		req.Name,
		req.Email,
		req.PhoneNumber,
		req.Address,
		req.JobPayout,
		scheduledDay,
		startTime,
		endTime,
		req.Notes,
		req.CustomerSubmittedNotes,
		req.CompletedNotes,
		req.ServicesRequested,
		req.Draft,
	)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{"success": true})
}

// PUT /api/jobs/:id/completion
func (h *JobHandler) UpdateCompletionDetails(c *fiber.Ctx) error {
	idParam := c.Params("id")
	id, err := strconv.ParseInt(idParam, 10, 64)
	if err != nil || id <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid job ID"})
	}

	var req updateCompletionDetailsRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
	}

	var startTime *time.Time
	if req.StartTime != nil && strings.TrimSpace(*req.StartTime) != "" {
		parsedStart, err := time.Parse(time.RFC3339, strings.TrimSpace(*req.StartTime))
		if err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid start time format. Use RFC3339"})
		}
		startTime = &parsedStart
	}

	var endTime *time.Time
	if req.EndTime != nil && strings.TrimSpace(*req.EndTime) != "" {
		parsedEnd, err := time.Parse(time.RFC3339, strings.TrimSpace(*req.EndTime))
		if err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid end time format. Use RFC3339"})
		}
		endTime = &parsedEnd
	}

	if err := h.service.UpdateCompletionDetails(c.UserContext(), id, startTime, endTime, req.CompletedNotes); err != nil {
		if strings.Contains(err.Error(), "end time cannot be before start time") {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{"success": true})
}

// PUT /api/jobs/:id/schedule
func (h *JobHandler) UpdateSchedule(c *fiber.Ctx) error {
	idParam := c.Params("id")
	id, err := strconv.ParseInt(idParam, 10, 64)
	if err != nil || id <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid job ID"})
	}

	var req updateJobScheduleRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
	}

	if req.ScheduledDay == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Scheduled day is required"})
	}

	scheduledDay, err := time.Parse("2006-01-02", req.ScheduledDay)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid date format. Use YYYY-MM-DD"})
	}

	if err := h.service.UpdateSchedule(
		c.UserContext(),
		id,
		scheduledDay,
		req.Notes,
		req.ServicesRequested,
	); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{"success": true})
}

// POST /api/jobs/:id/start
func (h *JobHandler) SetStartTime(c *fiber.Ctx) error {
	idParam := c.Params("id")
	id, err := strconv.ParseInt(idParam, 10, 64)
	if err != nil || id <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid job ID"})
	}

	var req setStartTimeRequest
	if len(c.Body()) > 0 {
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
		}
	}

	startTime := time.Now().UTC()
	if req.StartTime != nil && *req.StartTime != "" {
		parsedStart, err := time.Parse(time.RFC3339, *req.StartTime)
		if err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid start time format. Use RFC3339"})
		}
		startTime = parsedStart
	}

	if err := h.service.SetStartTime(c.UserContext(), id, startTime); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success":    true,
		"start_time": startTime.Format(time.RFC3339),
	})
}

// POST /api/jobs/team/:id/complete
func (h *JobHandler) SetEndTime(c *fiber.Ctx) error {
	id, err := strconv.ParseInt(c.Params("id"), 10, 64)
	if err != nil || id <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid job ID"})
	}

	var req setEndTimeRequest
	if len(c.Body()) > 0 {
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
		}
	}

	endTime := time.Now().UTC()
	if req.EndTime != nil && *req.EndTime != "" {
		parsedEnd, err := time.Parse(time.RFC3339, *req.EndTime)
		if err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid end time format. Use RFC3339"})
		}
		endTime = parsedEnd
	}

	var images []service.CompletionImageInput
	if cached, ok := c.Locals("parsed_completion_images").([]service.CompletionImageInput); ok {
		images = cached
	}

	imageURLs, err := h.service.SetEndTime(c.UserContext(), id, endTime, req.CompletedNotes, images)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success":           true,
		"end_time":          endTime.Format(time.RFC3339),
		"completion_images": imageURLs,
	})
}

// POST /api/jobs/:id/draft
func (h *JobHandler) UnSetDraft(c *fiber.Ctx) error {
	idParam := c.Params("id")
	id, err := strconv.ParseInt(idParam, 10, 64)
	if err != nil || id <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid job ID"})
	}

	var req struct {
		ScheduledDay *time.Time `json:"scheduled_day"`
	}
	if err := c.BodyParser(&req); err != nil && len(c.Body()) > 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid request body"})
	}

	var scheduledDay time.Time
	if req.ScheduledDay != nil {
		scheduledDay = *req.ScheduledDay
	}

	if err := h.service.UnSetDraft(c.UserContext(), id, scheduledDay); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success": true,
		"draft":   true,
	})
}

// DELETE /api/jobs/:id
func (h *JobHandler) Delete(c *fiber.Ctx) error {
	idParam := c.Params("id")
	id, err := strconv.ParseInt(idParam, 10, 64)
	if err != nil || id <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid job ID"})
	}

	err = h.service.DeleteJob(c.UserContext(), id)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{"success": true})
}
