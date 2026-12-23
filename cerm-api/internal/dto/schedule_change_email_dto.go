package dto

import (
	"encoding/json"
	"time"
)

type ScheduleChangeEmailDTO struct {
	Emails            []string        `json:"emails"`
	TeamName          string          `json:"team_name"`
	Name              string          `json:"name"`
	Address           string          `json:"address"`
	ServicesRequested json.RawMessage `json:"services_requested"`
	ScheduledDate     *time.Time      `json:"scheduled_date,omitempty"`
}
