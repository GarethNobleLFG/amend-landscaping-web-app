package service

import (
	"fmt"
	"html"

	"email-service-api/internal/dto"
	"email-service-api/pkg/utils"
)

type DenialEmailService struct {
	sendEmailSvc *SendEmailService
}

func NewDenialEmailService(sendEmailSvc *SendEmailService) *DenialEmailService {
	return &DenialEmailService{sendEmailSvc: sendEmailSvc}
}

func (s *DenialEmailService) SendDenialEmail(profile dto.JobProfileDTO, customMessage string) error {
	commercial := utils.GetCommercialCopy(profile.IsCommercial)
	customMessageHtml := utils.BuildCustomMessageBlock(customMessage, "#dc2626")

	htmlBody := fmt.Sprintf(`
        <div style="font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            %s

            <div style="padding: 30px 20px; background-color: #ffffff;">
                <p style="color: #334155; font-size: 18px; margin-top: 0;">Dear %s,</p>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Thank you for reaching out to Amend Landscaping. Unfortunately, we are <strong>unable to fulfill your %sservice request</strong> at this time.
                    This can sometimes be due to our current scheduling capacity, service area constraints, or the specific nature of the request.
                </p>

                %s

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    We sincerely appreciate your interest in our services and hope we might have the opportunity to serve you and your business in the future.
                </p>

                <p style="color: #334155; font-size: 16px; font-weight: bold; margin-bottom: 0;">
                    Warm regards,<br>
                    The Amend Landscaping Team
                </p>
            </div>

            %s
        </div>
    `,
		utils.CancellationHeader,
		html.EscapeString(profile.Name),
		commercial.Prefix,
		customMessageHtml,
		utils.StandardFooter(),
	)

	subject := "Update Regarding Your Amend Landscaping Request"
	if profile.IsCommercial {
		subject = "Update Regarding Your Commercial Landscaping Request"
	}

	err := s.sendEmailSvc.SendEmail(profile.Email, subject, htmlBody)
	if err != nil {
		return fmt.Errorf("error sending denial email to %s: %w", profile.Email, err)
	}

	return nil
}
