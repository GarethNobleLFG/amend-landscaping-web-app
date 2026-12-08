package enums

type RepeatInterval string

const (
	RepeatNone     RepeatInterval = ""
	RepeatWeekly   RepeatInterval = "weekly"
	RepeatBiweekly RepeatInterval = "biweekly"
	RepeatMonthly  RepeatInterval = "monthly"
)
