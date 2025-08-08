package database

import (
	"fmt"
	"log"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"

	"hundredcube-backend/config"
	"hundredcube-backend/models"
)

var DB *gorm.DB

func InitDB(appConfig *config.Config) {
	var err error
	dsn := appConfig.DatabaseURL

	DB, err = gorm.Open(mysql.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	// Auto-migrate the core models
	fmt.Println("Migrating core models...")
	if err := DB.AutoMigrate(&models.User{}, &models.Cube{}); err != nil {
		log.Fatalf("Failed to migrate core models: %v", err)
	}

	// Migrate cube schema if needed
	fmt.Println("Checking cube schema...")
	if err := MigrateCubeSchema(DB); err != nil {
		log.Fatalf("Failed to migrate cube schema: %v", err)
	}

	// Auto-migrate the new payment models (CheckoutSession, Payment, Subscription)
	fmt.Println("Migrating payment models...")
	if err := DB.AutoMigrate(
		&models.CheckoutSession{},
		&models.Payment{},
		&models.Subscription{},
	); err != nil {
		log.Fatalf("Failed to migrate payment models: %v", err)
	}

	// Auto-migrate subscription models using the dedicated function from payment_models.go
	fmt.Println("Migrating subscription models...")
	if err := models.AutoMigrateSubscriptionModels(DB); err != nil {
		log.Fatalf("Failed to migrate subscription models: %v", err)
	}

	// Create indexes for better performance
	fmt.Println("Creating payment model indexes...")
	if err := CreatePaymentIndexes(DB); err != nil {
		log.Fatalf("Failed to create payment indexes: %v", err)
	}

	// Create subscription-specific indexes using the function from payment_models.go
	fmt.Println("Creating subscription indexes...")
	if err := models.CreateSubscriptionIndexes(DB); err != nil {
		log.Fatalf("Failed to create subscription indexes: %v", err)
	}

	fmt.Println("Database migrated successfully!")
}

// CreatePaymentIndexes creates indexes for the payment models from models.go
func CreatePaymentIndexes(db *gorm.DB) error {
	// Helper function to create index safely
	createIndexSafely := func(indexName, tableName, columns string) error {
		var count int64
		err := db.Raw("SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?",
			tableName, indexName).Scan(&count).Error
		if err != nil {
			return err
		}

		if count == 0 {
			sql := fmt.Sprintf("CREATE INDEX %s ON %s(%s)", indexName, tableName, columns)
			return db.Exec(sql).Error
		}
		return nil
	}

	// CheckoutSession indexes
	if err := createIndexSafely("idx_checkout_session_user_id", "checkout_sessions", "user_id"); err != nil {
		return fmt.Errorf("failed to create checkout session user_id index: %v", err)
	}

	if err := createIndexSafely("idx_checkout_session_status", "checkout_sessions", "status"); err != nil {
		return fmt.Errorf("failed to create checkout session status index: %v", err)
	}

	if err := createIndexSafely("idx_checkout_session_created_at", "checkout_sessions", "created_at"); err != nil {
		return fmt.Errorf("failed to create checkout session created_at index: %v", err)
	}

	// Payment indexes
	if err := createIndexSafely("idx_payment_user_id", "payments", "user_id"); err != nil {
		return fmt.Errorf("failed to create payment user_id index: %v", err)
	}

	if err := createIndexSafely("idx_payment_status", "payments", "status"); err != nil {
		return fmt.Errorf("failed to create payment status index: %v", err)
	}

	if err := createIndexSafely("idx_payment_checkout_id", "payments", "checkout_id"); err != nil {
		return fmt.Errorf("failed to create payment checkout_id index: %v", err)
	}

	if err := createIndexSafely("idx_payment_created_at", "payments", "created_at"); err != nil {
		return fmt.Errorf("failed to create payment created_at index: %v", err)
	}

	// Subscription indexes
	if err := createIndexSafely("idx_subscription_user_id", "subscriptions", "user_id"); err != nil {
		return fmt.Errorf("failed to create subscription user_id index: %v", err)
	}

	if err := createIndexSafely("idx_subscription_status", "subscriptions", "status"); err != nil {
		return fmt.Errorf("failed to create subscription status index: %v", err)
	}

	if err := createIndexSafely("idx_subscription_polar_id", "subscriptions", "polar_subscription_id"); err != nil {
		return fmt.Errorf("failed to create subscription polar_subscription_id index: %v", err)
	}

	if err := createIndexSafely("idx_subscription_period_end", "subscriptions", "current_period_end"); err != nil {
		return fmt.Errorf("failed to create subscription current_period_end index: %v", err)
	}

	return nil
}
