package service

import (
	"fmt"

	"email-service-api/pkg/utils"
)

type ScheduleNotificationEmailService struct {
	batchEmailSvc *BatchEmailService
}

func NewScheduleNotificationEmailService(batchEmailSvc *BatchEmailService) *ScheduleNotificationEmailService {
	return &ScheduleNotificationEmailService{batchEmailSvc: batchEmailSvc}
}

func (s *ScheduleNotificationEmailService) SendWeeklyScheduleNotificationEmails(emails []string) error {
	if len(emails) == 0 {
		return nil
	}

	subject := "Login to Check Weekly Job Schedule — Amend Portal"
	htmlBody := fmt.Sprintf(`
        <div style="font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            %s

            <div style="padding: 30px 20px; background-color: #ffffff;">
                <p style="color: #334155; font-size: 18px; margin-top: 0;"><strong>Hello Team,</strong></p>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Login to Amend Portal to check your job schedule for the week! Your assigned jobs, scheduled dates, and site details are ready for review.
                </p>

                <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; border-left: 4px solid #16a34a; margin: 24px 0;">
                    <h3 style="color: #0f172a; margin-top: 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px;">Weekly Schedule Reminders</h3>
                    <p style="color: #475569; margin: 10px 0;"><strong>Review Your Assignments:</strong> Confirm your scheduled job days, locations, and service details.</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Check Daily Updates:</strong> Keep an eye on your dashboard and schedule for any mid-week additions or time adjustments. Email notifications will also be sent for these.</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Questions or Conflicts:</strong> Reach out to your Team Lead or Admin right away if you have any questions, comments, or need assistance.</p>
                </div>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Please log in to the Amend Portal before the start of your shift so your team is ready to roll.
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
		utils.StandardFooter(),
	)

	jobs := make([]BatchEmailJob, 0, len(emails))
	for _, email := range emails {
		jobs = append(jobs, BatchEmailJob{
			Recipient: email,
			Subject:   subject,
			HTMLBody:  htmlBody,
		})
	}

	if err := s.batchEmailSvc.SendBatch(jobs); err != nil {
		return fmt.Errorf("error sending weekly schedule notification emails: %w", err)
	}

	return nil
}
