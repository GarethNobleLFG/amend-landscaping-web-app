package service

import (
	"context"
	"fmt"

	"cerm-api/internal/dto"
	"cerm-api/internal/enums"
	"cerm-api/internal/model"
	"cerm-api/internal/repository/http"
)

type EmailService interface {
	SendApproval(profile model.JobProfile, customMessage string) error
	SendDenial(profile model.JobProfile, customMessage string) error
	SendWeeklyScheduleNotification(ctx context.Context) error
	SendJobCreated(payload dto.ScheduleChangeEmailDTO) error
	SendJobEdited(payload dto.ScheduleChangeEmailDTO) error
	SendJobRemoved(payload dto.ScheduleChangeEmailDTO) error
}

type emailService struct {
	emailRepo http.EmailRepository
	userSvc   UserService // or *userService depending on your package's exported type/interface
}

func NewEmailService(emailRepo http.EmailRepository, userSvc UserService) EmailService {
	return &emailService{
		emailRepo: emailRepo,
		userSvc:   userSvc,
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

func (s *emailService) SendWeeklyScheduleNotification(ctx context.Context) error {
	emails, err := s.userSvc.GetEmailsByRoles(ctx, enums.RoleTeamLead, enums.RoleEmployee)
	if err != nil {
		return fmt.Errorf("failed to resolve recipient emails for weekly schedule notification: %w", err)
	}

	if len(emails) == 0 {
		return nil
	}

	if err := s.emailRepo.SendWeeklyScheduleNotificationEmails(emails); err != nil {
		return fmt.Errorf("failed to send weekly schedule notification emails: %w", err)
	}

	return nil
}

func (s *emailService) SendJobCreated(payload dto.ScheduleChangeEmailDTO) error {
	if len(payload.Emails) == 0 {
		return nil
	}

	if err := s.emailRepo.SendJobCreatedEmail(payload); err != nil {
		return fmt.Errorf("failed to send job created email for %q: %w", payload.Name, err)
	}

	return nil
}

func (s *emailService) SendJobEdited(payload dto.ScheduleChangeEmailDTO) error {
	if len(payload.Emails) == 0 {
		return nil
	}

	if err := s.emailRepo.SendJobEditedEmail(payload); err != nil {
		return fmt.Errorf("failed to send job edited email for %q: %w", payload.Name, err)
	}

	return nil
}

func (s *emailService) SendJobRemoved(payload dto.ScheduleChangeEmailDTO) error {
	if len(payload.Emails) == 0 {
		return nil
	}

	if err := s.emailRepo.SendJobRemovedEmail(payload); err != nil {
		return fmt.Errorf("failed to send job removed email for %q: %w", payload.Name, err)
	}

	return nil
}
