package utils

import (
	"encoding/json"
	"fmt"
	"html"
	"strings"
	"time"
)

type CommercialCopy struct {
	Prefix       string
	TitlePrefix  string
	PropertyText string
	BadgeHTML    string
	BorderColor  string
}

func GetCommercialCopy(isCommercial bool) CommercialCopy {
	if isCommercial {
		return CommercialCopy{
			Prefix:       "commercial ",
			TitlePrefix:  "Commercial ",
			PropertyText: "Commercial Property",
			BadgeHTML:    "<strong>COMMERCIAL</strong> ",
			BorderColor:  "#2563eb",
		}
	}

	return CommercialCopy{
		Prefix:       "",
		TitlePrefix:  "",
		PropertyText: "Residential Property",
		BadgeHTML:    "",
		BorderColor:  "#16a34a",
	}
}

func FormatAppointmentDate(scheduledDate *string, createdAt string) string {
	var dateToUse string
	if scheduledDate != nil && *scheduledDate != "" {
		dateToUse = *scheduledDate
	} else {
		dateToUse = createdAt
	}

	appointmentDate := "TBD"
	if parsedTime, err := time.Parse(time.RFC3339, dateToUse); err == nil {
		appointmentDate = parsedTime.Format("Monday, January 2, 2006")
	} else if dateToUse != "" {
		appointmentDate = dateToUse
	}

	return appointmentDate
}

func FormatServicesRequested(raw any) string {
	servicesList := "None specified"
	if raw == nil {
		return servicesList
	}

	var servicesMap map[string]bool

	switch v := raw.(type) {
	case map[string]bool:
		servicesMap = v
	case json.RawMessage:
		if len(v) > 0 {
			_ = json.Unmarshal(v, &servicesMap)
		}
	case []byte:
		if len(v) > 0 {
			_ = json.Unmarshal(v, &servicesMap)
		}
	case string:
		if strings.TrimSpace(v) != "" {
			_ = json.Unmarshal([]byte(v), &servicesMap)
		}
	}

	if len(servicesMap) > 0 {
		var parsedServices []string
		for key, active := range servicesMap {
			if active {
				formattedName := strings.ReplaceAll(key, "_", " ")
				words := strings.Fields(formattedName)
				for i, w := range words {
					if len(w) > 0 {
						words[i] = strings.ToUpper(w[:1]) + w[1:]
					}
				}
				parsedServices = append(parsedServices, strings.Join(words, " "))
			}
		}
		if len(parsedServices) > 0 {
			servicesList = strings.Join(parsedServices, ", ")
		}
	}

	return servicesList
}

func BuildCustomMessageBlock(customMessage, accentColor string) string {
	trimmed := strings.TrimSpace(customMessage)
	if trimmed == "" {
		return ""
	}

	return fmt.Sprintf(`
        <div style="background-color: #f8fafc; border-left: 4px solid %s; padding: 16px; margin: 24px 0; border-radius: 4px;">
            <p style="color: #475569; font-size: 14px; margin: 0 0 8px 0; font-weight: bold; text-transform: uppercase; letter-spacing: 0.05em;">A message from our team:</p>
            <p style="color: #1e293b; font-size: 16px; margin: 0; line-height: 1.5; font-style: italic;">"%s"</p>
        </div>
    `, accentColor, html.EscapeString(trimmed))
}

func JoinAddressParts(address string, city, state, zip *string) string {
	addressParts := []string{html.EscapeString(address)}
	if city != nil && *city != "" {
		addressParts = append(addressParts, html.EscapeString(*city))
	}
	if state != nil && *state != "" {
		addressParts = append(addressParts, html.EscapeString(*state))
	}
	if zip != nil && *zip != "" {
		addressParts = append(addressParts, html.EscapeString(*zip))
	}
	return strings.Join(addressParts, ", ")
}
