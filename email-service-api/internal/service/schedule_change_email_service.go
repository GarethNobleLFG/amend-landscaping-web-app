package service

import (
	"fmt"
	"html"
	"time"

	"email-service-api/internal/dto"
	"email-service-api/pkg/utils"
)

var easternLoc = func() *time.Location {
	loc, err := time.LoadLocation("America/New_York")
	if err != nil {
		return time.FixedZone("EST", -5*60*60)
	}
	return loc
}()

type ScheduleChangeEmailService struct {
	batchEmailSvc *BatchEmailService
}

func NewScheduleChangeEmailService(batchEmailSvc *BatchEmailService) *ScheduleChangeEmailService {
	return &ScheduleChangeEmailService{batchEmailSvc: batchEmailSvc}
}

func (s *ScheduleChangeEmailService) SendJobCreatedEmail(profile dto.ScheduleChangeEmailDTO) error {
	if len(profile.Emails) == 0 {
		return nil
	}

	subject := "New Job Scheduled — Amend Portal"
	htmlBody := s.buildScheduleChangeEmail(
		profile,
		"New Job Scheduled",
		"A new job has been added to your schedule in the Amend Portal. Please review the details below.",
		"#16a34a",
		"Scheduled Date",
	)

	return s.sendBatch(profile.Emails, subject, htmlBody, "job created")
}

func (s *ScheduleChangeEmailService) SendJobEditedEmail(profile dto.ScheduleChangeEmailDTO) error {
	if len(profile.Emails) == 0 {
		return nil
	}

	subject := "Job Schedule Updated — Amend Portal"
	htmlBody := s.buildScheduleChangeEmail(
		profile,
		"Job Schedule Updated",
		"One of your scheduled jobs has been updated in the Amend Portal. Please review the latest details below.",
		"#d97706",
		"Updated Scheduled Date",
	)

	return s.sendBatch(profile.Emails, subject, htmlBody, "job edited")
}

func (s *ScheduleChangeEmailService) SendJobRemovedEmail(profile dto.ScheduleChangeEmailDTO) error {
	if len(profile.Emails) == 0 {
		return nil
	}

	subject := "Job Removed from Schedule — Amend Portal"
	htmlBody := s.buildScheduleChangeEmail(
		profile,
		"Job Removed from Schedule",
		"A job has been removed from your schedule in the Amend Portal. Please see the details below for reference.",
		"#dc2626",
		"Previous Scheduled Date",
	)

	return s.sendBatch(profile.Emails, subject, htmlBody, "job removed")
}

func (s *ScheduleChangeEmailService) sendBatch(emails []string, subject string, htmlBody string, action string) error {
	jobs := make([]BatchEmailJob, 0, len(emails))
	for _, email := range emails {
		jobs = append(jobs, BatchEmailJob{
			Recipient: email,
			Subject:   subject,
			HTMLBody:  htmlBody,
		})
	}

	if err := s.batchEmailSvc.SendBatch(jobs); err != nil {
		return fmt.Errorf("error sending %s emails: %w", action, err)
	}

	return nil
}

func (s *ScheduleChangeEmailService) buildScheduleChangeEmail(
	profile dto.ScheduleChangeEmailDTO,
	heading string,
	intro string,
	accentColor string,
	dateLabel string,
) string {
	servicesList := html.EscapeString(utils.FormatServicesRequested(profile.ServicesRequested))

	teamGreeting := "Hello Team,"
	if profile.TeamName != "" {
		teamGreeting = fmt.Sprintf("Hello %s,", html.EscapeString(profile.TeamName))
	}

	scheduledDateText := "Not scheduled"
	if profile.ScheduledDate != nil {
		scheduledDateText = profile.ScheduledDate.In(easternLoc).Format(time.RFC1123)
	}

	return fmt.Sprintf(`
        <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            %s

            <div style="padding: 30px 20px; background-color: #ffffff;">
                <p style="color: #334155; font-size: 18px; margin-top: 0;"><strong>%s</strong></p>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    %s
                </p>

                <div style="background-color: #f1f5f9; padding: 20px; border-radius: 8px; border-left: 4px solid %s; margin: 24px 0;">
                    <h3 style="color: #0f172a; margin-top: 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px;">%s</h3>
                    <p style="color: #475569; margin: 10px 0;"><strong>Job Name:</strong> %s</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Address:</strong> %s</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Services Requested:</strong> %s</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>%s:</strong> %s</p>
                </div>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Please log in to the Amend Portal for full job details and reach out to your Team Lead or Admin if you have any questions.
                </p>

                <p style="color: #334155; font-size: 16px; font-weight: bold; margin-bottom: 0;">
                    System Notification<br>
                    Amend Landscaping
                </p>
            </div>

            %s
        </div>
    `,
		utils.BookingHeader,
		teamGreeting,
		html.EscapeString(intro),
		accentColor,
		html.EscapeString(heading),
		html.EscapeString(profile.Name),
		html.EscapeString(profile.Address),
		servicesList,
		html.EscapeString(dateLabel),
		html.EscapeString(scheduledDateText),
		utils.StandardFooter(),
	)
}
