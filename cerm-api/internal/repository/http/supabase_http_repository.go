package http

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"
)

const jobObjectsPrefix = "jobs/"

type StorageObjectEntry struct {
	Name      string     `json:"name"`
	ID        *string    `json:"id"`
	CreatedAt *time.Time `json:"created_at"`
}

type SupabaseHTTPRepo interface {
	UploadObject(ctx context.Context, objectPath string, contentType string, data []byte) (string, error)
	ListObjects(ctx context.Context, limit, offset int) ([]StorageObjectEntry, error)
	DeleteObjects(ctx context.Context, prefixes []string) error
}

type supabaseHTTPRepo struct {
	baseURL    string
	serviceKey string
	bucket     string
	httpClient *http.Client
}

func NewSupabaseHTTPRepo() (SupabaseHTTPRepo, error) {
	baseURL := strings.TrimSpace(os.Getenv("SUPABASE_URL"))
	serviceKey := strings.TrimSpace(os.Getenv("SUPABASE_SERVICE_ROLE_KEY"))
	bucket := strings.TrimSpace(os.Getenv("SUPABASE_JOB_IMAGES_BUCKET"))

	if baseURL == "" {
		return nil, fmt.Errorf("SUPABASE_URL is required")
	}
	if serviceKey == "" {
		return nil, fmt.Errorf("SUPABASE_SERVICE_ROLE_KEY is required")
	}
	if bucket == "" {
		bucket = "job-completion-images"
	}

	return &supabaseHTTPRepo{
		baseURL:    strings.TrimRight(baseURL, "/"),
		serviceKey: serviceKey,
		bucket:     bucket,
		httpClient: &http.Client{Timeout: 30 * time.Second},
	}, nil
}

func (r *supabaseHTTPRepo) UploadObject(ctx context.Context, objectPath string, contentType string, data []byte) (string, error) {
	fullPath := jobObjectsPrefix + objectPath
	uploadURL := fmt.Sprintf("%s/storage/v1/object/%s/%s", r.baseURL, r.bucket, fullPath)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, uploadURL, bytes.NewReader(data))
	if err != nil {
		return "", fmt.Errorf("failed to create upload request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+r.serviceKey)
	req.Header.Set("apikey", r.serviceKey)
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}
	req.Header.Set("x-upsert", "true")

	resp, err := r.httpClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("failed to upload image to supabase: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 2048))
		return "", fmt.Errorf("supabase upload failed (%d): %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}

	return fmt.Sprintf("%s/storage/v1/object/public/%s/%s", r.baseURL, r.bucket, fullPath), nil
}

func (r *supabaseHTTPRepo) ListObjects(ctx context.Context, limit, offset int) ([]StorageObjectEntry, error) {
	payload, err := json.Marshal(map[string]any{
		"prefix": jobObjectsPrefix,
		"limit":  limit,
		"offset": offset,
	})
	if err != nil {
		return nil, err
	}

	url := fmt.Sprintf("%s/storage/v1/object/list/%s", r.baseURL, r.bucket)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}

	req.Header.Set("Authorization", "Bearer "+r.serviceKey)
	req.Header.Set("apikey", r.serviceKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := r.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 2048))
		return nil, fmt.Errorf("supabase list failed (%d): %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}

	var entries []StorageObjectEntry
	if err := json.NewDecoder(resp.Body).Decode(&entries); err != nil {
		return nil, err
	}
	return entries, nil
}

func (r *supabaseHTTPRepo) DeleteObjects(ctx context.Context, objectNames []string) error {
	fullPaths := make([]string, len(objectNames))
	for i, name := range objectNames {
		fullPaths[i] = jobObjectsPrefix + name
	}

	payload, err := json.Marshal(map[string][]string{"prefixes": fullPaths})
	if err != nil {
		return err
	}

	url := fmt.Sprintf("%s/storage/v1/object/%s", r.baseURL, r.bucket)
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, url, bytes.NewReader(payload))
	if err != nil {
		return err
	}

	req.Header.Set("Authorization", "Bearer "+r.serviceKey)
	req.Header.Set("apikey", r.serviceKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := r.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 2048))
		return fmt.Errorf("supabase delete failed (%d): %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}
	return nil
}
