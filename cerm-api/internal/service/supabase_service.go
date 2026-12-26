package service

import (
	"context"
	"fmt"
	"log"
	"mime"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	httprepo "cerm-api/internal/repository/http"

	"github.com/google/uuid"
)

const (
	completionImageMaxAge = 5 * time.Minute // TODO: revert to 14 * 24 * time.Hour after testing
	jobObjectsPrefix      = "jobs/"
)

type SupabaseService interface {
	UploadJobCompletionImage(ctx context.Context, jobID int64, filename string, contentType string, data []byte) (string, error)
	DeleteExpiredCompletionImages(ctx context.Context, batchSize, workers int, dryRun bool) (int, int, error)
}

type supabaseService struct {
	repo httprepo.SupabaseHTTPRepo
}

func NewSupabaseService(repo httprepo.SupabaseHTTPRepo) (SupabaseService, error) {
	if repo == nil {
		return nil, fmt.Errorf("supabase http repository is required")
	}
	return &supabaseService{repo: repo}, nil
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
	objectPath := fmt.Sprintf("%s%s%s", jobObjectsPrefix, uuid.NewString(), ext)
	return s.repo.UploadObject(ctx, objectPath, contentType, data)
}

func (s *supabaseService) collectExpiredObjects(ctx context.Context, expired *[]string) (time.Time, error) {
	const pageSize = 500
	cutoff := time.Now().UTC().Add(-completionImageMaxAge)

	for offset := 0; ; offset += pageSize {
		if ctx.Err() != nil {
			return cutoff, ctx.Err()
		}

		entries, err := s.repo.ListObjects(ctx, pageSize, offset)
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
				*expired = append(*expired, jobObjectsPrefix+strings.TrimPrefix(e.Name, jobObjectsPrefix))
			}
		}

		if len(entries) < pageSize {
			break
		}
	}
	return cutoff, nil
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

			if err := s.repo.DeleteObjects(ctx, paths); err != nil {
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
