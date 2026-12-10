package service

import (
	"fmt"

	"cerm-api/internal/model"
	"cerm-api/internal/repository/http"
)

type EmailService interface {
	SendApproval(profile model.JobProfile, customMessage string) error
	SendDenial(profile model.JobProfile, customMessage string) error
}

type emailService struct {
	emailRepo http.EmailRepository
}

func NewEmailService(emailRepo http.EmailRepository) EmailService {
	return &emailService{
		emailRepo: emailRepo,
	}
}

func (s *emailService) SendApproval(profile model.JobProfile, customMessage string) error {
	err := s.emailRepo.SendApprovalEmail(profile, customMessage)
	if err != nil {
		return fmt.Errorf("failed to send approval email for job %d: %w", profile.ID, err)
	}

	return nil
}

func (s *emailService) SendDenial(profile model.JobProfile, customMessage string) error {
	err := s.emailRepo.SendDenialEmail(profile, customMessage)
	if err != nil {
		return fmt.Errorf("failed to send denial email for job %d: %w", profile.ID, err)
	}

	return nil
}
