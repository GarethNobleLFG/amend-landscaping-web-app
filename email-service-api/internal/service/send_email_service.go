package service

import (
	"fmt"

	"email-service-api/internal/repository/http"
)

type SendEmailService struct {
	repo *http.SMTPEmailRepository
}

func NewSendEmailService(repo *http.SMTPEmailRepository) *SendEmailService {
	return &SendEmailService{repo: repo}
}

func (s *SendEmailService) SendEmail(toEmail, subject, htmlBody string) error {
	if err := s.repo.SendEmail(toEmail, subject, htmlBody); err != nil {
		return fmt.Errorf("send email service error: %w", err)
	}

	return nil
}
