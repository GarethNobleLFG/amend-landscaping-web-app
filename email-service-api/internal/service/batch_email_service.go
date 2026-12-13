package service

import (
	"fmt"
	"strings"
	"sync"
)

type BatchEmailJob struct {
	Recipient string
	Subject   string
	HTMLBody  string
}

type batchEmailResult struct {
	recipient string
	err       error
}

type BatchEmailService struct {
	sendEmailSvc *SendEmailService
	workerCount  int
}

func NewBatchEmailService(sendEmailSvc *SendEmailService, workerCount int) *BatchEmailService {
	if workerCount < 1 {
		workerCount = 4
	}
	return &BatchEmailService{
		sendEmailSvc: sendEmailSvc,
		workerCount:  workerCount,
	}
}

func (b *BatchEmailService) SendBatch(jobs []BatchEmailJob) error {
	if len(jobs) == 0 {
		return nil
	}

	jobCh := make(chan BatchEmailJob, len(jobs))
	resultCh := make(chan batchEmailResult, len(jobs))

	var wg sync.WaitGroup
	for i := 0; i < b.workerCount; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for job := range jobCh {
				recipient := strings.TrimSpace(job.Recipient)
				if recipient == "" {
					continue
				}
				err := b.sendEmailSvc.SendEmail(recipient, job.Subject, job.HTMLBody)
				resultCh <- batchEmailResult{
					recipient: recipient,
					err:       err,
				}
			}
		}()
	}

	for _, job := range jobs {
		jobCh <- job
	}
	close(jobCh)

	go func() {
		wg.Wait()
		close(resultCh)
	}()

	var failedRecipients []string
	for res := range resultCh {
		if res.err != nil {
			failedRecipients = append(failedRecipients, fmt.Sprintf("%s (%v)", res.recipient, res.err))
		}
	}

	if len(failedRecipients) > 0 {
		return fmt.Errorf("failed to send batch emails to: %s", strings.Join(failedRecipients, "; "))
	}

	return nil
}
