package models

import (
	"time"
)

// User represents the user model
type User struct {
	ID              uint   `gorm:"primaryKey"`
	Email           string `gorm:"unique;not null"`
	PasswordHash    string `gorm:"not null"`
	Username        string `gorm:"unique"`
	IsPaid          bool   `gorm:"default:false"`
	IsCreator       bool   `gorm:"default:false"`
	Description     string
	CubeCountLimit  int `gorm:"default:100"`
	MaxImageUploads int `gorm:"default:0"`
	ImageUploads    int `gorm:"default:0"`
	ProfilePicture  string
	CreatedAt       time.Time
	UpdatedAt       time.Time
}

// Cube represents the cube model
// Updated to match SQL schema
// position: int, content_type: string, content_data: string, caption: string
// Deprecated: Type, ContentURL
type Cube struct {
	ID          uint   `gorm:"primaryKey"`
	UserID      uint   `gorm:"not null"`
	Position    int    `gorm:"not null"`
	ContentType string `gorm:"not null"` // 'image', 'link', 'text', 'empty'
	ContentData string // file path, link, or text
	Caption     string // optional
	CreatedAt   time.Time
	UpdatedAt   time.Time
}

// Payment-related models

type CheckoutSession struct {
	ID         uint       `json:"id" gorm:"primaryKey"`
	UserID     uint       `json:"user_id" gorm:"not null"`
	CheckoutID string     `json:"checkout_id" gorm:"unique;not null;type:varchar(100)"`
	Amount     int        `json:"amount"`
	Status     string     `json:"status" gorm:"type:varchar(20);default:'pending'"`
	CreatedAt  time.Time  `json:"created_at"`
	UpdatedAt  time.Time  `json:"updated_at"`
	DeletedAt  *time.Time `gorm:"index"`

	User User `json:"user" gorm:"foreignKey:UserID"`
}

type Payment struct {
	ID         uint       `json:"id" gorm:"primaryKey"`
	UserID     uint       `json:"user_id" gorm:"not null"`
	CheckoutID string     `json:"checkout_id" gorm:"type:varchar(100)"`
	Amount     int        `json:"amount"`
	Currency   string     `json:"currency"`
	Status     string     `json:"status" gorm:"type:varchar(20);default:'pending'"`
	CreatedAt  time.Time  `json:"created_at"`
	UpdatedAt  time.Time  `json:"updated_at"`
	DeletedAt  *time.Time `gorm:"index"`

	User User `json:"user" gorm:"foreignKey:UserID"`
}

type Subscription struct {
	ID                  uint       `json:"id" gorm:"primaryKey"`
	UserID              uint       `json:"user_id" gorm:"not null"`
	PolarSubscriptionID string     `json:"polar_subscription_id" gorm:"unique;type:varchar(100)"`
	Status              string     `json:"status" gorm:"type:varchar(20);default:'pending'"`
	CurrentPeriodStart  time.Time  `json:"current_period_start"`
	CurrentPeriodEnd    time.Time  `json:"current_period_end"`
	CreatedAt           time.Time  `json:"created_at"`
	UpdatedAt           time.Time  `json:"updated_at"`
	DeletedAt           *time.Time `gorm:"index"`

	User User `json:"user" gorm:"foreignKey:UserID"`
}
