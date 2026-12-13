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

	"cerm-api/internal/model"
)

type EmailRepository interface {
	SendApprovalEmail(profile model.JobProfile, customMessage string) error
	SendDenialEmail(profile model.JobProfile, customMessage string) error
	SendWeeklyScheduleNotificationEmails(emails []string) error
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
			Timeout: 10 * time.Second,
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

func (r *httpEmailRepository) SendApprovalEmail(profile model.JobProfile, customMessage string) error {
	url := fmt.Sprintf("%s/api/emails/approve", r.baseURL)

	reqPayload := profileEmailRequestPayload{
		Profile:       profile,
		CustomMessage: customMessage,
	}

	bodyBytes, err := json.Marshal(reqPayload)
	if err != nil {
		return fmt.Errorf("failed to marshal approval payload: %w", err)
	}

	req, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(bodyBytes))
	if err != nil {
		return fmt.Errorf("failed to create approval HTTP request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := r.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send approval email request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		return fmt.Errorf(
			"email service returned non-2xx status for approval: %d — %s",
			resp.StatusCode,
			strings.TrimSpace(string(respBody)),
		)
	}

	return nil
}

func (r *httpEmailRepository) SendDenialEmail(profile model.JobProfile, customMessage string) error {
	url := fmt.Sprintf("%s/api/emails/deny", r.baseURL)

	reqPayload := profileEmailRequestPayload{
		Profile:       profile,
		CustomMessage: customMessage,
	}

	bodyBytes, err := json.Marshal(reqPayload)
	if err != nil {
		return fmt.Errorf("failed to marshal denial payload: %w", err)
	}

	req, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(bodyBytes))
	if err != nil {
		return fmt.Errorf("failed to create denial HTTP request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := r.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send denial email request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		return fmt.Errorf(
			"email service returned non-2xx status for denial: %d — %s",
			resp.StatusCode,
			strings.TrimSpace(string(respBody)),
		)
	}

	return nil
}

func (r *httpEmailRepository) SendWeeklyScheduleNotificationEmails(emails []string) error {
	if len(emails) == 0 {
		return nil
	}

	url := fmt.Sprintf("%s/api/emails/weekly-schedule-notification", r.baseURL)

	reqPayload := weeklyScheduleNotificationPayload{
		Emails: emails,
	}

	bodyBytes, err := json.Marshal(reqPayload)
	if err != nil {
		return fmt.Errorf("failed to marshal weekly schedule notification payload: %w", err)
	}

	req, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(bodyBytes))
	if err != nil {
		return fmt.Errorf("failed to create weekly schedule notification HTTP request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := r.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send weekly schedule notification request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		return fmt.Errorf(
			"email service returned non-2xx status for weekly schedule notification: %d — %s",
			resp.StatusCode,
			strings.TrimSpace(string(respBody)),
		)
	}

	return nil
}
