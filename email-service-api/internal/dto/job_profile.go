package dto

import (
	"encoding/json"
	"time"
)

type JobProfileDTO struct {
	ID                int64           `json:"id"`
	Name              string          `json:"name"`
	Email             string          `json:"email"`
	PhoneNumber       string          `json:"phone_number"`
	Address           string          `json:"address"`
	City              string          `json:"city"`
	State             string          `json:"state"`
	Zip               string          `json:"zip"`
	ServicesRequested json.RawMessage `json:"services_requested"`
	ScheduledDate     *time.Time      `json:"scheduled_date,omitempty"`
	Description       *string         `json:"description,omitempty"`
	Approved          bool            `json:"approved"`
	Active            bool            `json:"active"`
	IsCommercial      bool            `json:"is_commercial"`
	IsSeen            bool            `json:"is_seen"`
	ReferralInfo      *string         `json:"referral_info,omitempty"`
	Schedule          *string         `json:"schedule,omitempty"`
	AdminNotes        *string         `json:"admin_notes,omitempty"`
	JobPayout         *float64        `json:"job_payout,omitempty"`
	CreatedAt         time.Time       `json:"created_at"`
	UpdatedAt         time.Time       `json:"updated_at"`
}
