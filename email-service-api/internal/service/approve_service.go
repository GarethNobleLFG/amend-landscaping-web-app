package service

import (
	"fmt"
	"html"

	"email-service-api/internal/dto"
	"email-service-api/pkg/utils"
)

type ApprovalEmailService struct {
	sendEmailSvc *SendEmailService
}

func NewApprovalEmailService(sendEmailSvc *SendEmailService) *ApprovalEmailService {
	return &ApprovalEmailService{sendEmailSvc: sendEmailSvc}
}

func (s *ApprovalEmailService) SendApprovalEmail(profile dto.JobProfileDTO, customMessage string) error {
	servicesList := html.EscapeString(utils.FormatServicesRequested(profile.ServicesRequested))
	customMessageHtml := utils.BuildCustomMessageBlock(customMessage, "#16a34a")
	commercial := utils.GetCommercialCopy(profile.IsCommercial)

	htmlBody := fmt.Sprintf(`
        <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            %s

            <div style="padding: 30px 20px; background-color: #ffffff;">
                <p style="color: #334155; font-size: 18px; margin-top: 0;">Dear %s,</p>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Thank you for choosing Amend Landscaping! We are thrilled to inform you that your %sservice request has been reviewed and <strong>officially approved</strong> by our team.
                </p>

                %s

                <div style="background-color: #f1f5f9; padding: 20px; border-radius: 8px; margin: 24px 0;">
                    <h3 style="color: #0f172a; margin-top: 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px;">%sAppointment Details</h3>
                    <p style="color: #475569; margin: 10px 0;"><strong>Address:</strong> %s</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Services Requested:</strong> %s</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Property Type:</strong> %s</p>
                </div>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    Our crew is ready to deliver top-quality service. If you need to make any changes, please contact us as soon as possible.
                </p>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    We look forward to transforming your outdoor %sspace!
                </p>

                <p style="color: #334155; font-size: 16px; font-weight: bold; margin-bottom: 0;">
                    Warm regards,<br>
                    The Amend Landscaping Team
                </p>
            </div>

            %s
        </div>
    `,
		utils.ApprovalHeader,
		html.EscapeString(profile.Name),
		commercial.Prefix,
		customMessageHtml,
		commercial.TitlePrefix,
		html.EscapeString(profile.Address),
		servicesList,
		commercial.PropertyText,
		commercial.Prefix,
		utils.StandardFooter(),
	)

	subject := "Thank You for Choosing Amend Landscaping!"

	err := s.sendEmailSvc.SendEmail(profile.Email, subject, htmlBody)
	if err != nil {
		return fmt.Errorf("error sending approval email to %s: %w", profile.Email, err)
	}

	return nil
}
