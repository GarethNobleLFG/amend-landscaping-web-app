package dto

import "cerm-api/internal/enums"

type ApprovedJobProfilesQuery struct {
	Limit     int
	Offset    int
	SortBy    enums.SortBy
	SortOrder enums.SortOrder
}
