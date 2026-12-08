package utils

import (
	"time"

	"cerm-api/internal/enums"
)

// AdvanceTime returns a new *time.Time shifted by step occurrences of interval.
// Returns nil if t is nil, or a copy of t if step <= 0 or interval is unrecognized.
func AdvanceTime(t *time.Time, interval enums.RepeatInterval, step int) *time.Time {
	if t == nil {
		return nil
	}

	copied := *t
	if step <= 0 {
		return &copied
	}

	var next time.Time
	switch interval {
	case enums.RepeatWeekly:
		next = copied.AddDate(0, 0, step*7)
	case enums.RepeatBiweekly:
		next = copied.AddDate(0, 0, step*14)
	case enums.RepeatMonthly:
		next = copied.AddDate(0, step, 0)
	default:
		next = copied
	}

	return &next
}
