package utils

import "time"

// CurrentESTWeekRange returns the inclusive Monday 00:00:00 through Sunday 23:59:59.999999999
// bounds for the week containing now in a fixed EST (-05:00) zone.
func CurrentESTWeekRange(now time.Time) (time.Time, time.Time) {
	est := time.FixedZone("EST", -5*3600)
	nowEST := now.In(est)

	// Days since Monday (Monday = 0, Tuesday = 1, ..., Sunday = 6)
	daysSinceMonday := (int(nowEST.Weekday()) + 6) % 7

	monday := nowEST.AddDate(0, 0, -daysSinceMonday)
	sunday := monday.AddDate(0, 0, 6)

	startDate := time.Date(monday.Year(), monday.Month(), monday.Day(), 0, 0, 0, 0, est)
	endDate := time.Date(sunday.Year(), sunday.Month(), sunday.Day(), 23, 59, 59, 999999999, est)

	return startDate, endDate
}

// IsWithinESTWeek reports whether scheduled falls inclusively within [weekStart, weekEnd]
// using weekStart's location.
func IsWithinESTWeek(scheduled, weekStart, weekEnd time.Time) bool {
	if scheduled.IsZero() {
		return false
	}
	loc := weekStart.Location()
	s := scheduled.In(loc)
	return !s.Before(weekStart) && !s.After(weekEnd)
}
