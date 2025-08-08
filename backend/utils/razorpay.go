package utils

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"strconv"
	"time"

	"github.com/razorpay/razorpay-go"
)

// ✅ Hardcoded Razorpay test credentials
var (
	RazorpayTestKey    = "rzp_test_OUi7jQx22qZEwX"
	RazorpayTestSecret = "WSiAcQlkN1gr9dzK8Z9eDqkt"
)

// Initializes and returns a Razorpay client
func NewRazorpayClient() *razorpay.Client {
	return razorpay.NewClient(RazorpayTestKey, RazorpayTestSecret)
}

// Creates a new Razorpay order and returns the order ID
func ExecuteRazorpay(order struct{ UserID string }) (string, error) {
	client := NewRazorpayClient()
	data := map[string]interface{}{
		"amount":   99900, // ₹999 in paise
		"currency": "INR",
		"receipt":  "rcpt_proplan_" + order.UserID,
	}

	fmt.Printf("Attempting to create Razorpay order with data: %+v\n", data)
	body, err := client.Order.Create(data, nil)
	if err != nil {
		fmt.Printf("Error creating Razorpay order: %v\n", err)
		return "", err
	}

	orderID, ok := body["id"].(string)
	if !ok {
		fmt.Printf("Error: Failed to parse Razorpay order ID from response: %+v\n", body)
		return "", errors.New("failed to parse Razorpay order ID")
	}

	fmt.Printf("Successfully created Razorpay order with ID: %s\n", orderID)
	return orderID, nil
}

// Fetches the amount from a Razorpay order
func GetAmountFromRazorPay(orderID string) (float64, error) {
	client := NewRazorpayClient()

	fmt.Printf("Attempting to fetch Razorpay order with ID: %s\n", orderID)
	order, err := client.Order.Fetch(orderID, nil, nil)
	if err != nil {
		fmt.Printf("Error fetching Razorpay order %s: %v\n", orderID, err)
		return 0, fmt.Errorf("failed to fetch Razorpay order: %w", err)
	}

	rawAmount, ok := order["amount"]
	if !ok {
		fmt.Printf("Error: Amount field missing in Razorpay response for order %s: %+v\n", orderID, order)
		return 0, errors.New("amount field missing in Razorpay response")
	}

	switch v := rawAmount.(type) {
	case int:
		fmt.Printf("Fetched amount for order %s: %d (int)\n", orderID, v)
		return float64(v) / 100.0, nil
	case float64:
		fmt.Printf("Fetched amount for order %s: %f (float64)\n", orderID, v)
		return v / 100.0, nil
	case string:
		amt, err := strconv.ParseFloat(v, 64)
		if err != nil {
			fmt.Printf("Error: Invalid amount string for order %s: %s\n", orderID, v)
			return 0, fmt.Errorf("invalid amount string: %s", v)
		}
		fmt.Printf("Fetched amount for order %s: %s (string, parsed to %f)\n", orderID, v, amt)
		return amt / 100.0, nil
	default:
		fmt.Printf("Error: Unsupported amount type for order %s: %T\n", orderID, v)
		return 0, fmt.Errorf("unsupported amount type: %T", v)
	}
}

// Generates HMAC SHA256 signature for Razorpay
func GenerateSignature(data string, secret string) string {
	h := hmac.New(sha256.New, []byte(secret))
	h.Write([]byte(data))
	return hex.EncodeToString(h.Sum(nil))
}

// Verifies Razorpay payment signature and status
func RazorPaymentVerification(paymentID, razorpayOrderID, razorpaySignature string) error {
	client := NewRazorpayClient()

	fmt.Printf("Starting Razorpay payment verification for paymentID: %s, orderID: %s\n", paymentID, razorpayOrderID)
	signatureString := fmt.Sprintf("%s|%s", razorpayOrderID, paymentID)
	expectedSignature := GenerateSignature(signatureString, RazorpayTestSecret)
	fmt.Printf("Generated expected signature: %s, Received signature: %s\n", expectedSignature, razorpaySignature)
	if expectedSignature != razorpaySignature {
		fmt.Printf("Error: Razorpay signature verification failed. Expected: %s, Got: %s\n", expectedSignature, razorpaySignature)
		return errors.New("razorpay signature verification failed")
	}

	fmt.Printf("Signature verified successfully. Attempting to fetch payment details for paymentID: %s\n", paymentID)
	paymentDetails, err := client.Payment.Fetch(paymentID, nil, nil)
	if err != nil {
		fmt.Printf("Error fetching payment details for paymentID %s: %v\n", paymentID, err)
		return fmt.Errorf("failed to fetch payment details: %w", err)
	}

	status, ok := paymentDetails["status"].(string)
	if !ok || status != "captured" {
		fmt.Printf("Error: Payment not captured or status missing for paymentID %s. Status: %v\n", paymentID, status)
		return fmt.Errorf("payment not captured, status: %v", status)
	}

	fmt.Printf("Payment verification successful for paymentID: %s. Status: %s\n", paymentID, status)
	return nil
}

// Generates a unique invoice ID
func GenerateInvoiceID(userID string) string {
	return fmt.Sprintf("INV-%s-%d", userID, time.Now().UnixNano())
}
