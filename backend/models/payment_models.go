package models

import (
	"fmt"
	"time"

	"gorm.io/gorm"
)

// User_pay represents a user in the system (basic structure)
type User_pay struct {
	ID        uint           `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID    string         `json:"user_id" gorm:"uniqueIndex;not null;size:100"`
	Email     string         `json:"email" gorm:"type:varchar(255);uniqueIndex;not null"`
	FirstName string         `json:"first_name" gorm:"type:varchar(100);not null"`
	LastName  string         `json:"last_name" gorm:"type:varchar(100);not null"`
	Phone     string         `json:"phone" gorm:"type:varchar(20);index"`
	IsActive  bool           `json:"is_active" gorm:"default:true"`
	CreatedAt time.Time      `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt time.Time      `json:"updated_at" gorm:"autoUpdateTime"`
	DeletedAt gorm.DeletedAt `json:"deleted_at,omitempty" gorm:"index"`

	// Relationships - only subscription orders
	SubscriptionOrders []SubscriptionOrder_pay `json:"subscription_orders,omitempty" gorm:"foreignKey:UserID;references:UserID"`
}

type SubscriptionOrder_pay struct {
	ID              string    `json:"id" gorm:"primaryKey;size:100"`
	UserID          string    `json:"user_id" gorm:"type:varchar(100);not null"`
	PlanType        string    `json:"plan_type" gorm:"type:varchar(50);not null"`
	Amount          int       `json:"amount" gorm:"not null"`
	Currency        string    `json:"currency" gorm:"type:varchar(10);default:'INR'"`
	Status          string    `json:"status" gorm:"type:varchar(20);default:'pending'"`
	RazorpayOrderID string    `json:"razorpay_order_id" gorm:"type:varchar(100);unique"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	// One-to-one relationship with PaymentTransaction
	PaymentTransaction *PaymentTransaction_pay `json:"payment_transaction,omitempty" gorm:"foreignKey:OrderID"`
}

type PaymentTransaction_pay struct {
	ID                string    `json:"id" gorm:"primaryKey;type:varchar(100)"`
	OrderID           string    `json:"order_id" gorm:"type:varchar(100);not null;unique"`
	RazorpayPaymentID string    `json:"razorpay_payment_id" gorm:"type:varchar(100)"`
	RazorpaySignature string    `json:"razorpay_signature" gorm:"type:varchar(255)"`
	Status            string    `json:"status" gorm:"type:varchar(20);default:'pending'"`
	Amount            int       `json:"amount"`
	Currency          string    `json:"currency" gorm:"type:varchar(10);default:'INR'"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}

type SubscriptionPlan struct {
	ID          uint      `json:"id" gorm:"primaryKey;autoIncrement"`
	PlanID      string    `json:"plan_id" gorm:"type:varchar(100);uniqueIndex;not null"`
	Name        string    `json:"name" gorm:"type:varchar(255);not null"`
	Description string    `json:"description" gorm:"type:text"`
	Price       float64   `json:"price" gorm:"not null"`
	Currency    string    `json:"currency" gorm:"type:varchar(10);default:'INR';not null"`
	Duration    int       `json:"duration" gorm:"not null"` // Duration in days
	IsActive    bool      `json:"is_active" gorm:"default:true"`
	CreatedAt   time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt   time.Time `json:"updated_at" gorm:"autoUpdateTime"`
}

// =============================================================================
// TABLE CREATION AND INDEXES
// =============================================================================

func AutoMigrateSubscriptionModels(db *gorm.DB) error {
	if err := db.Exec("SET FOREIGN_KEY_CHECKS = 0").Error; err != nil {
		return fmt.Errorf("failed to disable foreign key checks: %v", err)
	}

	err := db.AutoMigrate(
		&User_pay{},
		&SubscriptionPlan{},
		&SubscriptionOrder_pay{},
		&PaymentTransaction_pay{},
	)

	if fkErr := db.Exec("SET FOREIGN_KEY_CHECKS = 1").Error; fkErr != nil {
		return fmt.Errorf("failed to re-enable foreign key checks: %v", fkErr)
	}

	if err != nil {
		return fmt.Errorf("migration failed: %v", err)
	}

	return nil
}

func CreateSubscriptionIndexes(db *gorm.DB) error {
	createIndexSafely := func(indexName, tableName, columns string) error {
		var count int64
		err := db.Raw("SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?", tableName, indexName).Scan(&count).Error
		if err != nil {
			return err
		}

		if count == 0 {
			sql := fmt.Sprintf("CREATE INDEX %s ON %s(%s)", indexName, tableName, columns)
			return db.Exec(sql).Error
		}
		return nil
	}

	if err := createIndexSafely("idx_subscription_order_user_status", "subscription_order_pays", "user_id, status"); err != nil {
		return fmt.Errorf("failed to create subscription order user status index: %v", err)
	}

	if err := createIndexSafely("idx_subscription_order_plan_status", "subscription_order_pays", "plan_type, status"); err != nil {
		return fmt.Errorf("failed to create subscription order plan status index: %v", err)
	}

	if err := createIndexSafely("idx_payment_transaction_status", "payment_transaction_pays", "status, created_at"); err != nil {
		return fmt.Errorf("failed to create payment transaction status index: %v", err)
	}

	return nil
}

// =============================================================================
// ENUMS AND CONSTANTS
// =============================================================================

const (
	PaymentStatusPending  = "Pending"
	PaymentStatusPaid     = "Paid"
	PaymentStatusFailed   = "Failed"
	PaymentStatusRefunded = "Refunded"
)

const (
	SubscriptionStatusActive    = "active"
	SubscriptionStatusCancelled = "cancelled"
	SubscriptionStatusExpired   = "expired"
	SubscriptionStatusPending   = "pending"
)

const (
	TransactionStatusCreated = "Created"
	TransactionStatusSuccess = "Success"
	TransactionStatusFailed  = "Failed"
	TransactionStatusPending = "Pending"
)

const (
	PlanIDPro = "pro-plan"
)
