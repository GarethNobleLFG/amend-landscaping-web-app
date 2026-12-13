package service

import (
	"fmt"
	"html"
	"strings"

	"email-service-api/internal/model"
	"email-service-api/pkg/utils"
)

type AdminNotificationEmailService struct {
	sendEmailSvc *SendEmailService
}

func NewAdminNotificationEmailService(sendEmailSvc *SendEmailService) *AdminNotificationEmailService {
	return &AdminNotificationEmailService{sendEmailSvc: sendEmailSvc}
}

func (s *AdminNotificationEmailService) SendAdminNotificationEmail(appointment model.Appointment, adminEmail string) error {
	appointmentDate := html.EscapeString(utils.FormatAppointmentDate(appointment.ScheduledDate, appointment.CreatedAt))
	servicesList := html.EscapeString(utils.FormatServicesRequested(appointment.ServicesRequested))
	commercial := utils.GetCommercialCopy(appointment.IsCommercial)

	phoneStr := "Not provided"
	if appointment.PhoneNumber != nil && strings.TrimSpace(*appointment.PhoneNumber) != "" {
		phoneStr = html.EscapeString(*appointment.PhoneNumber)
	}

	notesHtml := ""
	if appointment.Description != nil && strings.TrimSpace(*appointment.Description) != "" {
		notesHtml = fmt.Sprintf(
			`<p style="color: #475569; margin: 10px 0;"><strong>Additional Notes:</strong> %s</p>`,
			html.EscapeString(*appointment.Description),
		)
	}

	fullAddress := utils.JoinAddressParts(appointment.Address, appointment.City, appointment.State, appointment.Zip)
	escapedName := html.EscapeString(appointment.Name)
	escapedEmail := html.EscapeString(appointment.Email)

	propertyTypeText := "Residential Property 🏠"
	if appointment.IsCommercial {
		propertyTypeText = "COMMERCIAL PROPERTY 🏢"
	}

	htmlBody := fmt.Sprintf(`
        <div style="font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            %s

            <div style="padding: 30px 20px; background-color: #ffffff;">
                <p style="color: #334155; font-size: 18px; margin-top: 0;"><strong>Hello Team,</strong></p>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    A new %sservice appointment request has just been submitted via the website. Below are the details of the request:
                </p>

                <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; border-left: 4px solid %s; margin: 24px 0;">
                    <h3 style="color: #0f172a; margin-top: 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px;">Customer Details</h3>
                    <p style="color: #475569; margin: 10px 0;"><strong>Name:</strong> %s</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Email:</strong> <a href="mailto:%s" style="color: #16a34a; text-decoration: none;">%s</a></p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Phone:</strong> %s</p>

                    <h3 style="color: #0f172a; margin-top: 20px; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px;">Request Details</h3>
                    <p style="color: #475569; margin: 10px 0;"><strong>Property Type:</strong> %s</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Requested Date:</strong> %s</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Address:</strong> %s</p>
                    <p style="color: #475569; margin: 10px 0;"><strong>Services Requested:</strong> %s</p>
                    %s
                </div>

                <p style="color: #475569; font-size: 16px; line-height: 1.6;">
                    You can review, approve, or deny this request by logging into your admin dashboard.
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
		commercial.BadgeHTML,
		commercial.BorderColor,
		escapedName,
		escapedEmail,
		escapedEmail,
		phoneStr,
		propertyTypeText,
		appointmentDate,
		fullAddress,
		servicesList,
		notesHtml,
		utils.StandardFooter(),
	)

	subject := fmt.Sprintf("New Service Request: %s", appointment.Name)
	if appointment.IsCommercial {
		subject = fmt.Sprintf("⚠️ NEW COMMERCIAL REQUEST: %s", appointment.Name)
	}

	err := s.sendEmailSvc.SendEmail(adminEmail, subject, htmlBody)
	if err != nil {
		return fmt.Errorf("error sending admin notification email to %s: %w", adminEmail, err)
	}

	return nil
}
