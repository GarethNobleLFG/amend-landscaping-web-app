package http

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"cerm-api/internal/dto"
	"cerm-api/internal/model"
)

type EmailRepository interface {
	SendApprovalEmail(profile model.JobProfile, customMessage string) error
	SendDenialEmail(profile model.JobProfile, customMessage string) error
	SendWeeklyScheduleNotificationEmails(emails []string) error
	SendJobCreatedEmail(payload dto.ScheduleChangeEmailDTO) error
	SendJobEditedEmail(payload dto.ScheduleChangeEmailDTO) error
	SendJobRemovedEmail(payload dto.ScheduleChangeEmailDTO) error
}

type httpEmailRepository struct {
	baseURL    string
	httpClient *http.Client
}

func NewHTTPEmailRepository() EmailRepository {
	baseURL := os.Getenv("EMAIL_SERVICE_API_URL")
	if baseURL == "" {
		baseURL = "http://localhost:3000"
	}

	return &httpEmailRepository{
		baseURL: strings.TrimRight(baseURL, "/"),
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

type profileEmailRequestPayload struct {
	Profile       model.JobProfile `json:"profile"`
	CustomMessage string           `json:"custom_message"`
}

type weeklyScheduleNotificationPayload struct {
	Emails []string `json:"emails"`
}

type scheduleChangeEmailRequestPayload struct {
	Profile dto.ScheduleChangeEmailDTO `json:"profile"`
}

func (r *httpEmailRepository) SendApprovalEmail(profile model.JobProfile, customMessage string) error {
	url := fmt.Sprintf("%s/api/emails/approve", r.baseURL)

	reqPayload := profileEmailRequestPayload{
		Profile:       profile,
		CustomMessage: customMessage,
	}

	return r.postJSON(url, reqPayload, "approval")
}

func (r *httpEmailRepository) SendDenialEmail(profile model.JobProfile, customMessage string) error {
	url := fmt.Sprintf("%s/api/emails/deny", r.baseURL)

	reqPayload := profileEmailRequestPayload{
		Profile:       profile,
		CustomMessage: customMessage,
	}

	return r.postJSON(url, reqPayload, "denial")
}

func (r *httpEmailRepository) SendWeeklyScheduleNotificationEmails(emails []string) error {
	if len(emails) == 0 {
		return nil
	}

	url := fmt.Sprintf("%s/api/emails/weekly-schedule-notification", r.baseURL)

	reqPayload := weeklyScheduleNotificationPayload{
		Emails: emails,
	}

	return r.postJSON(url, reqPayload, "weekly schedule notification")
}

func (r *httpEmailRepository) SendJobCreatedEmail(payload dto.ScheduleChangeEmailDTO) error {
	if len(payload.Emails) == 0 {
		return nil
	}

	url := fmt.Sprintf("%s/api/emails/schedule-change/job-created", r.baseURL)
	return r.postJSON(url, scheduleChangeEmailRequestPayload{Profile: payload}, "job created")
}

func (r *httpEmailRepository) SendJobEditedEmail(payload dto.ScheduleChangeEmailDTO) error {
	if len(payload.Emails) == 0 {
		return nil
	}

	url := fmt.Sprintf("%s/api/emails/schedule-change/job-edited", r.baseURL)
	return r.postJSON(url, scheduleChangeEmailRequestPayload{Profile: payload}, "job edited")
}

func (r *httpEmailRepository) SendJobRemovedEmail(payload dto.ScheduleChangeEmailDTO) error {
	if len(payload.Emails) == 0 {
		return nil
	}

	url := fmt.Sprintf("%s/api/emails/schedule-change/job-removed", r.baseURL)
	return r.postJSON(url, scheduleChangeEmailRequestPayload{Profile: payload}, "job removed")
}

func (r *httpEmailRepository) postJSON(url string, payload any, label string) error {
	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("failed to marshal %s payload: %w", label, err)
	}

	req, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(bodyBytes))
	if err != nil {
		return fmt.Errorf("failed to create %s HTTP request: %w", label, err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := r.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send %s email request: %w", label, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		return fmt.Errorf(
			"email service returned non-2xx status for %s: %d — %s",
			label,
			resp.StatusCode,
			strings.TrimSpace(string(respBody)),
		)
	}

	return nil
}
