package enums

type SortBy string

const (
	SortByName         SortBy = "name"
	SortByLastServiced SortBy = "last_serviced"
)

type SortOrder string

const (
	SortOrderAsc  SortOrder = "asc"
	SortOrderDesc SortOrder = "desc"
)
