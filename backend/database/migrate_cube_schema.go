package database

import (
	"fmt"

	"gorm.io/gorm"
)

// MigrateCubeSchema updates the existing cubes table to match the new schema
func MigrateCubeSchema(db *gorm.DB) error {
	fmt.Println("Migrating cube schema...")

	// Check if the old columns exist
	var hasOldColumns bool
	err := db.Raw("SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'cubes' AND column_name = 'type'").Scan(&hasOldColumns).Error
	if err != nil {
		return fmt.Errorf("failed to check for old columns: %v", err)
	}

	if hasOldColumns {
		fmt.Println("Found old schema, migrating to new schema...")

		// Add new columns if they don't exist
		if err := db.Exec("ALTER TABLE cubes ADD COLUMN IF NOT EXISTS content_type VARCHAR(50)").Error; err != nil {
			return fmt.Errorf("failed to add content_type column: %v", err)
		}

		if err := db.Exec("ALTER TABLE cubes ADD COLUMN IF NOT EXISTS content_data TEXT").Error; err != nil {
			return fmt.Errorf("failed to add content_data column: %v", err)
		}

		if err := db.Exec("ALTER TABLE cubes ADD COLUMN IF NOT EXISTS position INT DEFAULT 0").Error; err != nil {
			return fmt.Errorf("failed to add position column: %v", err)
		}

		if err := db.Exec("ALTER TABLE cubes ADD COLUMN IF NOT EXISTS caption TEXT").Error; err != nil {
			return fmt.Errorf("failed to add caption column: %v", err)
		}

		// Migrate data from old columns to new columns
		if err := db.Exec("UPDATE cubes SET content_type = type WHERE content_type IS NULL").Error; err != nil {
			return fmt.Errorf("failed to migrate type to content_type: %v", err)
		}

		if err := db.Exec("UPDATE cubes SET content_data = content_url WHERE content_data IS NULL").Error; err != nil {
			return fmt.Errorf("failed to migrate content_url to content_data: %v", err)
		}

		// Drop old columns
		if err := db.Exec("ALTER TABLE cubes DROP COLUMN IF EXISTS type").Error; err != nil {
			return fmt.Errorf("failed to drop type column: %v", err)
		}

		if err := db.Exec("ALTER TABLE cubes DROP COLUMN IF EXISTS content_url").Error; err != nil {
			return fmt.Errorf("failed to drop content_url column: %v", err)
		}

		fmt.Println("Cube schema migration completed successfully!")
	} else {
		fmt.Println("New schema already exists, skipping migration.")
	}

	return nil
}
