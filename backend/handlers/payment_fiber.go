package handlers

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"
	"time"

	"hundredcube-backend/middleware"
	"hundredcube-backend/models"
	"hundredcube-backend/utils"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/razorpay/razorpay-go"
	"gorm.io/gorm"
)

// CreateSubscriptionOrderHandler creates a Razorpay order for pro plan subscription
func CreateSubscriptionOrderHandler(db *gorm.DB) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userID := middleware.GetUserID(c)
		if userID == "" {
			fmt.Println("Error: CreateSubscriptionOrderHandler - User not authenticated")
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "User not authenticated",
			})
		}
		fmt.Printf("CreateSubscriptionOrderHandler: User %s attempting to create subscription order.\n", userID)

		// First, get the user from the main users table to get their details
		var mainUser models.User
		if err := db.First(&mainUser, userID).Error; err != nil {
			fmt.Printf("Error: CreateSubscriptionOrderHandler - User %s not found in main users table: %v\n", userID, err)
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error": "User not found",
			})
		}

		// Create or find user in user_pays table
		userPay := models.User_pay{
			UserID:    userID,
			Email:     mainUser.Email,
			FirstName: mainUser.Username, // Using username as firstname since User model doesn't have separate first/last names
			LastName:  "",                // Empty for now, you can modify this based on your needs
			Phone:     "",                // Empty for now, add phone field to User model if needed
			IsActive:  true,
		}

		// Create or update user_pay record (FirstOrCreate will find existing or create new)
		if err := db.Where("user_id = ?", userID).FirstOrCreate(&userPay).Error; err != nil {
			fmt.Printf("Error: CreateSubscriptionOrderHandler - Failed to create/find user in user_pays table: %v\n", err)
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to create user record for payments",
			})
		}
		fmt.Printf("CreateSubscriptionOrderHandler: User record ensured in user_pays table for user %s.\n", userID)

		// Check if user already has an active subscription
		var existingOrder models.SubscriptionOrder_pay
		if err := db.Where("user_id = ? AND status = ?", userID, "completed").
			First(&existingOrder).Error; err == nil {
			fmt.Printf("Warning: User %s already has an active subscription.\n", userID)
			return c.Status(fiber.StatusConflict).JSON(fiber.Map{
				"error": "You already have an active pro subscription",
			})
		}

		// Hardcoded pro plan details
		const (
			planType   = "pro"
			price      = 99900 // ₹999 in paise
			currency   = "INR"
			receiptTag = "receipt_pro_plan_"
		)

		razorpayClient := razorpay.NewClient(os.Getenv("RAZORPAY_KEY_ID"), os.Getenv("RAZORPAY_KEY_SECRET"))

		data := map[string]interface{}{
			"amount":   price,
			"currency": currency,
			"receipt":  receiptTag + userID,
		}

		fmt.Printf("CreateSubscriptionOrderHandler: Creating Razorpay order with data: %+v\n", data)
		order, err := razorpayClient.Order.Create(data, nil)
		if err != nil {
			fmt.Printf("Error: CreateSubscriptionOrderHandler - Razorpay order creation failed for user %s: %v\n", userID, err)
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Razorpay order creation failed: " + err.Error(),
			})
		}
		fmt.Printf("CreateSubscriptionOrderHandler: Successfully created Razorpay order %s for user %s.\n", order["id"], userID)

		// Create subscription order record in database
		orderID := GenerateUniqueOrderID()
		subscriptionOrder := models.SubscriptionOrder_pay{
			ID:              orderID,
			UserID:          userID,
			PlanType:        planType,
			Amount:          price,
			Currency:        currency,
			Status:          "pending",
			RazorpayOrderID: order["id"].(string),
			CreatedAt:       time.Now(),
			UpdatedAt:       time.Now(),
		}

		if err := db.Create(&subscriptionOrder).Error; err != nil {
			fmt.Printf("Error: CreateSubscriptionOrderHandler - Failed to create subscription order: %v\n", err)
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to create subscription order",
			})
		}

		fmt.Printf("CreateSubscriptionOrderHandler: Successfully created subscription order %s for user %s.\n", orderID, userID)

		return c.JSON(fiber.Map{
			"success":  true,
			"order_id": order["id"],
			"amount":   price,
			"currency": currency,
			"plan":     planType,
		})
	}
}

// GetAmountHandler fetches the amount for a given Razorpay order ID
func GetAmountHandler() fiber.Handler {
	return func(c *fiber.Ctx) error {
		orderID := c.Params("orderID")
		if orderID == "" {
			fmt.Println("Error: GetAmountHandler - Order ID is required")
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "Order ID is required",
			})
		}
		fmt.Printf("GetAmountHandler: Fetching amount for order ID: %s\n", orderID)

		amount, err := utils.GetAmountFromRazorPay(orderID)
		if err != nil {
			fmt.Printf("Error: GetAmountHandler - Failed to fetch amount for order %s: %v\n", orderID, err)
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to fetch amount: " + err.Error(),
			})
		}
		fmt.Printf("GetAmountHandler: Successfully fetched amount %f for order %s.\n", amount, orderID)

		return c.JSON(fiber.Map{
			"success":  true,
			"order_id": orderID,
			"amount":   amount,
		})
	}
}

// VerifySubscriptionPaymentHandler verifies Razorpay payment and creates subscription record
func VerifySubscriptionPaymentHandler(db *gorm.DB) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userID := middleware.GetUserID(c)
		if userID == "" {
			fmt.Println("Error: VerifySubscriptionPaymentHandler - User not authenticated")
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "User not authenticated",
			})
		}
		fmt.Printf("VerifySubscriptionPaymentHandler: User %s attempting to verify subscription payment.\n", userID)

		var req struct {
			RazorpayPaymentID string `json:"razorpay_payment_id"`
			RazorpayOrderID   string `json:"razorpay_order_id"`
			RazorpaySignature string `json:"razorpay_signature"`
		}

		if err := c.BodyParser(&req); err != nil {
			fmt.Printf("Error: VerifySubscriptionPaymentHandler - Invalid request body from user %s: %v\n", userID, err)
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "Invalid body",
			})
		}

		// Verify signature
		expectedSignature := hmac.New(sha256.New, []byte(os.Getenv("RAZORPAY_KEY_SECRET")))
		data := req.RazorpayOrderID + "|" + req.RazorpayPaymentID
		expectedSignature.Write([]byte(data))
		generated := hex.EncodeToString(expectedSignature.Sum(nil))

		if generated != req.RazorpaySignature {
			fmt.Printf("Error: VerifySubscriptionPaymentHandler - Invalid signature for user %s\n", userID)
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "Invalid signature",
			})
		}
		fmt.Printf("VerifySubscriptionPaymentHandler: Signature verified for user %s.\n", userID)

		// Find the existing subscription order
		var subscriptionOrder models.SubscriptionOrder_pay
		if err := db.Where("razorpay_order_id = ? AND user_id = ?", req.RazorpayOrderID, userID).
			First(&subscriptionOrder).Error; err != nil {
			fmt.Printf("Error: VerifySubscriptionPaymentHandler - Subscription order not found: %v\n", err)
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error": "Subscription order not found",
			})
		}

		// Start transaction
		tx := db.Begin()
		now := time.Now()

		// 1. Update subscription order
		subscriptionOrder.Status = "completed"
		subscriptionOrder.UpdatedAt = now
		if err := tx.Save(&subscriptionOrder).Error; err != nil {
			tx.Rollback()
			fmt.Printf("Error: VerifySubscriptionPaymentHandler - Failed to update subscription order: %v\n", err)
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to update subscription order",
			})
		}

		// 2. Update main User model
		if err := tx.Model(&models.User{}).
			Where("id = ?", userID).
			Updates(map[string]interface{}{
				"is_paid":           true,
				"cube_count_limit":  1000000,
				"updated_at":        now,
				"max_image_uploads": 1000000,
				"description":       "Pro Plan User",
			}).Error; err != nil {
			tx.Rollback()
			fmt.Printf("Error: VerifySubscriptionPaymentHandler - Failed to update user: %v\n", err)
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to update user after payment",
			})
		}

		// 3. Create transaction record
		transaction := models.PaymentTransaction_pay{
			ID:                GenerateTransactionID(),
			OrderID:           subscriptionOrder.ID,
			RazorpayPaymentID: req.RazorpayPaymentID,
			RazorpaySignature: req.RazorpaySignature,
			Status:            "success",
			Amount:            subscriptionOrder.Amount,
			Currency:          subscriptionOrder.Currency,
			CreatedAt:         now,
			UpdatedAt:         now,
		}
		if err := tx.Create(&transaction).Error; err != nil {
			tx.Rollback()
			fmt.Printf("Error: VerifySubscriptionPaymentHandler - Failed to create transaction: %v\n", err)
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to create transaction",
			})
		}

		// 4. Commit transaction
		if err := tx.Commit().Error; err != nil {
			fmt.Printf("Error: VerifySubscriptionPaymentHandler - Transaction commit failed: %v\n", err)
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Transaction commit failed",
			})
		}

		fmt.Printf("VerifySubscriptionPaymentHandler: Pro subscription activated for user %s\n", userID)

		return c.JSON(fiber.Map{
			"success":        true,
			"order_id":       subscriptionOrder.ID,
			"payment_status": "paid",
			"subscription":   "active",
			"message":        "Pro plan activated successfully",
		})
	}
}

// GetSubscriptionHistoryHandler retrieves subscription history for a user
func GetSubscriptionHistoryHandler(db *gorm.DB) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userID := middleware.GetUserID(c)
		if userID == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "User not authenticated",
			})
		}

		// Get pagination parameters
		page := c.QueryInt("page", 1)
		limit := c.QueryInt("limit", 10)
		offset := (page - 1) * limit

		// Get status filter
		status := c.Query("status", "")

		// Build query
		query := db.Where("user_id = ?", userID)
		if status != "" {
			query = query.Where("status = ?", status)
		}

		// Get total count
		var totalCount int64
		query.Model(&models.SubscriptionOrder_pay{}).Count(&totalCount)

		// Get subscription orders with pagination and preload payment transactions
		var subscriptions []models.SubscriptionOrder_pay
		if err := query.Preload("PaymentTransaction").
			Order("created_at DESC").
			Offset(offset).
			Limit(limit).
			Find(&subscriptions).Error; err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to fetch subscription history",
			})
		}

		totalPages := (totalCount + int64(limit) - 1) / int64(limit)

		return c.JSON(fiber.Map{
			"success":       true,
			"subscriptions": subscriptions,
			"pagination": fiber.Map{
				"current_page": page,
				"total_pages":  totalPages,
				"total_count":  totalCount,
				"limit":        limit,
			},
		})
	}
}

// GetActiveSubscriptionHandler checks if user has an active subscription
func GetActiveSubscriptionHandler(db *gorm.DB) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userID := middleware.GetUserID(c)
		if userID == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "User not authenticated",
			})
		}

		var subscription models.SubscriptionOrder_pay
		err := db.Where("user_id = ? AND status = ?", userID, "completed").
			First(&subscription).Error

		if err != nil {
			if err == gorm.ErrRecordNotFound {
				return c.JSON(fiber.Map{
					"success":    true,
					"has_active": false,
					"message":    "No active subscription found",
				})
			}
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to check subscription status",
			})
		}

		return c.JSON(fiber.Map{
			"success":      true,
			"has_active":   true,
			"subscription": subscription,
		})
	}
}

// CancelSubscriptionHandler allows users to cancel their active subscription
func CancelSubscriptionHandler(db *gorm.DB) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userID := middleware.GetUserID(c)
		if userID == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "User not authenticated",
			})
		}

		orderID := c.Params("orderID")
		if orderID == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "Order ID is required",
			})
		}

		var subscription models.SubscriptionOrder_pay
		if err := db.Where("id = ? AND user_id = ?", orderID, userID).
			First(&subscription).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
					"error": "Subscription not found",
				})
			}
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to fetch subscription",
			})
		}

		if subscription.Status != "completed" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "Only active subscriptions can be cancelled",
			})
		}

		// Update subscription status
		subscription.Status = "cancelled"
		subscription.UpdatedAt = time.Now()

		if err := db.Save(&subscription).Error; err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to cancel subscription",
			})
		}

		return c.JSON(fiber.Map{
			"success":  true,
			"message":  "Subscription cancelled successfully",
			"order_id": orderID,
			"status":   "cancelled",
		})
	}
}

// Helper function to generate unique order ID
func GenerateUniqueOrderID() string {
	timestamp := time.Now().Unix()
	uuid := uuid.New().String()[:8]
	return fmt.Sprintf("SUB_%d_%s", timestamp, uuid)
}

// Helper function to generate transaction ID
func GenerateTransactionID() string {
	timestamp := time.Now().Unix()
	uuid := uuid.New().String()[:8]
	return fmt.Sprintf("TXN_%d_%s", timestamp, uuid)
}
