package main

import (
	"database/sql"
	"encoding/json"
	"log"
	"os"
	"time"

	_ "github.com/lib/pq"
)

func main() {
	// Source DB (Supabase Postgres)
	srcURL := getEnv(
		"SRC_DATABASE_URL",
		"...",
	)

	// Destination DB (cerm-api Database - cerm_db)
	destURL := getEnv(
		"DATABASE_URL",
		"...",
	)

	log.Println("🔌 Connecting to Source Database...")
	srcDB, err := sql.Open("postgres", srcURL)
	if err != nil {
		log.Fatalf("❌ Failed to open source DB connection: %v", err)
	}
	defer func() {
		if closeErr := srcDB.Close(); closeErr != nil {
			log.Printf("❌ Error closing source DB connection: %v", closeErr)
		}
	}()

	if err := srcDB.Ping(); err != nil {
		log.Fatalf("❌ Source DB ping failed: %v", err)
	}

	log.Println("🔌 Connecting to Destination Database...")
	destDB, err := sql.Open("postgres", destURL)
	if err != nil {
		log.Fatalf("❌ Failed to open destination DB connection: %v", err)
	}
	defer func() {
		if closeErr := destDB.Close(); closeErr != nil {
			log.Printf("❌ Error closing destination DB connection: %v", closeErr)
		}
	}()

	if err := destDB.Ping(); err != nil {
		log.Fatalf("❌ Destination DB ping failed: %v", err)
	}

	log.Println("📦 Fetching records from source appointments table...")
	rows, err := srcDB.Query(`
		SELECT name, email, "phoneNumber", address, city, state, zip,
		       "servicesRequested", "scheduledDate", description, approved,
		       is_commercial, is_seen, referral_info, "createdAt", "updatedAt"
		FROM appointments
	`)
	if err != nil {
		log.Fatalf("❌ Failed to query appointments table: %v", err)
	}
	defer func() {
		if closeErr := rows.Close(); closeErr != nil {
			log.Printf("❌ Error closing rows iterator: %v", closeErr)
		}
	}()

	insertQuery := `
		INSERT INTO job_profiles (
			name, email, phone_number, address, city, state, zip,
			services_requested, scheduled_date, description, approved,
			active, is_commercial, is_seen, referral_info,
			schedule, admin_notes, job_payout,
			created_at, updated_at
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7,
			$8, $9, $10, $11,
			$12, $13, $14, $15,
			NULL, NULL, NULL,
			$16, $17
		)
	`

	successCount := 0
	failureCount := 0
	rowIndex := 0

	for rows.Next() {
		rowIndex++

		var (
			name, email, phoneNumber, address, city, state, zip string
			servicesRequested                                   json.RawMessage
			scheduledDate                                       *time.Time
			description                                         *string
			approved, isCommercial, isSeen                      bool
			referralInfo                                        *string
			createdAt, updatedAt                                time.Time
		)

		err := rows.Scan(
			&name, &email, &phoneNumber, &address, &city, &state, &zip,
			&servicesRequested, &scheduledDate, &description, &approved,
			&isCommercial, &isSeen, &referralInfo, &createdAt, &updatedAt,
		)
		if err != nil {
			failureCount++
			log.Printf("❌ Row #%d scan failed: %v", rowIndex, err)
			continue
		}

		active := true

		_, err = destDB.Exec(
			insertQuery,
			name, email, phoneNumber, address, city, state, zip,
			servicesRequested, scheduledDate, description, approved,
			active, isCommercial, isSeen, referralInfo,
			createdAt, updatedAt,
		)
		if err != nil {
			failureCount++
			log.Printf("❌ Row #%d insert failed (email=%s): %v", rowIndex, email, err)
			continue
		}

		successCount++
	}

	if err := rows.Err(); err != nil {
		failureCount++
		log.Printf("❌ Row iteration error after reading %d rows: %v", rowIndex, err)
	}

	log.Printf("🏁 Migration finished! Inserted: %d, Failed: %d", successCount, failureCount)
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
