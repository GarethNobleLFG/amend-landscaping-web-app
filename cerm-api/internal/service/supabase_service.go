package service

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/google/uuid"
)

const completionImageMaxAge = 5 * time.Minute // TODO: revert to 14 * 24 * time.Hour after testing

type SupabaseService interface {
	UploadJobCompletionImage(ctx context.Context, jobID int64, filename string, contentType string, data []byte) (string, error)
	DeleteExpiredCompletionImages(ctx context.Context, batchSize, workers int, dryRun bool) (int, int, error)
}

type supabaseService struct {
	baseURL    string
	serviceKey string
	bucket     string
	httpClient *http.Client
}

type storageObjectEntry struct {
	Name      string     `json:"name"`
	ID        *string    `json:"id"`
	CreatedAt *time.Time `json:"created_at"`
}

func NewSupabaseService() (SupabaseService, error) {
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

	return &supabaseService{
		baseURL:    strings.TrimRight(baseURL, "/"),
		serviceKey: serviceKey,
		bucket:     bucket,
		httpClient: &http.Client{Timeout: 30 * time.Second},
	}, nil
}

func extensionForImage(filename string, contentType string) string {
	ext := strings.ToLower(filepath.Ext(filename))
	if ext != "" {
		return ext
	}

	mediaType, _, err := mime.ParseMediaType(contentType)
	if err != nil {
		return ".jpg"
	}

	switch mediaType {
	case "image/png":
		return ".png"
	case "image/webp":
		return ".webp"
	case "image/heic":
		return ".heic"
	case "image/heif":
		return ".heif"
	default:
		return ".jpg"
	}
}

func (s *supabaseService) UploadJobCompletionImage(
	ctx context.Context,
	jobID int64,
	filename string,
	contentType string,
	data []byte,
) (string, error) {
	if jobID <= 0 {
		return "", fmt.Errorf("invalid job ID")
	}

	ext := extensionForImage(filename, contentType)
	objectPath := fmt.Sprintf("jobs/%s%s", uuid.NewString(), ext)
	uploadURL := fmt.Sprintf("%s/storage/v1/object/%s/%s", s.baseURL, s.bucket, objectPath)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, uploadURL, bytes.NewReader(data))
	if err != nil {
		return "", fmt.Errorf("failed to create upload request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+s.serviceKey)
	req.Header.Set("apikey", s.serviceKey)
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}
	req.Header.Set("x-upsert", "true")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("failed to upload image to supabase: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 2048))
		return "", fmt.Errorf("supabase upload failed (%d): %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}

	return fmt.Sprintf("%s/storage/v1/object/public/%s/%s", s.baseURL, s.bucket, objectPath), nil
}

func (s *supabaseService) listStorageObjects(ctx context.Context, prefix string, limit, offset int) ([]storageObjectEntry, error) {
	payload, err := json.Marshal(map[string]any{
		"prefix": prefix,
		"limit":  limit,
		"offset": offset,
	})
	if err != nil {
		return nil, err
	}

	url := fmt.Sprintf("%s/storage/v1/object/list/%s", s.baseURL, s.bucket)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}

	req.Header.Set("Authorization", "Bearer "+s.serviceKey)
	req.Header.Set("apikey", s.serviceKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 2048))
		return nil, fmt.Errorf("supabase list failed (%d): %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}

	var entries []storageObjectEntry
	if err := json.NewDecoder(resp.Body).Decode(&entries); err != nil {
		return nil, err
	}
	return entries, nil
}

func (s *supabaseService) collectExpiredObjects(ctx context.Context, expired *[]string) (time.Time, error) {
	const pageSize = 500
	const prefix = "jobs/"
	cutoff := time.Now().UTC().Add(-completionImageMaxAge)

	for offset := 0; ; offset += pageSize {
		if ctx.Err() != nil {
			return cutoff, ctx.Err()
		}

		entries, err := s.listStorageObjects(ctx, prefix, pageSize, offset)
		if err != nil {
			return cutoff, err
		}
		if len(entries) == 0 {
			break
		}

		for _, e := range entries {
			if e.Name == "" || e.CreatedAt == nil {
				continue
			}
			if e.CreatedAt.Before(cutoff) {
				*expired = append(*expired, prefix+strings.TrimPrefix(e.Name, prefix))
			}
		}

		if len(entries) < pageSize {
			break
		}
	}
	return cutoff, nil
}

func (s *supabaseService) deleteStorageBatch(ctx context.Context, prefixes []string) error {
	payload, err := json.Marshal(map[string][]string{"prefixes": prefixes})
	if err != nil {
		return err
	}

	url := fmt.Sprintf("%s/storage/v1/object/%s", s.baseURL, s.bucket)
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, url, bytes.NewReader(payload))
	if err != nil {
		return err
	}

	req.Header.Set("Authorization", "Bearer "+s.serviceKey)
	req.Header.Set("apikey", s.serviceKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.httpClient.Do(req)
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

func (s *supabaseService) DeleteExpiredCompletionImages(
	ctx context.Context,
	batchSize, workers int,
	dryRun bool,
) (int, int, error) {
	if batchSize < 1 {
		batchSize = 100
	}
	if workers < 1 {
		workers = 4
	}

	var expired []string
	cutoff, err := s.collectExpiredObjects(ctx, &expired)
	if err != nil {
		return 0, 0, err
	}

	log.Printf("supabase cleanup found=%d expired before=%s dryRun=%v", len(expired), cutoff.Format(time.RFC3339), dryRun)
	if dryRun || len(expired) == 0 {
		return 0, 0, nil
	}

	var deleted, errs atomic.Int64
	sem := make(chan struct{}, workers)
	var wg sync.WaitGroup

	for i := 0; i < len(expired); i += batchSize {
		if ctx.Err() != nil {
			errs.Add(1)
			break
		}
		end := min(i+batchSize, len(expired))
		batch := expired[i:end]

		select {
		case <-ctx.Done():
			errs.Add(1)
			goto waitDone
		case sem <- struct{}{}:
		}

		wg.Add(1)
		go func(paths []string) {
			defer wg.Done()
			defer func() { <-sem }()

			if err := s.deleteStorageBatch(ctx, paths); err != nil {
				errs.Add(1)
				log.Printf("supabase cleanup delete failed count=%d err=%v", len(paths), err)
				return
			}
			deleted.Add(int64(len(paths)))
		}(batch)
	}

waitDone:
	wg.Wait()

	log.Printf("supabase cleanup finished deleted=%d errors=%d", deleted.Load(), errs.Load())
	return int(deleted.Load()), int(errs.Load()), nil
}
