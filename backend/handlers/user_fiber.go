package handlers

import (
	"fmt"
	"hundredcube-backend/database"
	"hundredcube-backend/models"
	"strconv"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

// GetUserPlanDetails handles fetching user's plan details
func GetUserPlanDetails(c *fiber.Ctx) error {
	userID := c.Locals("userID").(string)

	var foundUser models.User
	if result := database.DB.First(&foundUser, userID); result.Error != nil {
		if result.Error == gorm.ErrRecordNotFound {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "User not found"})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to fetch user"})
	}

	plan := "Free Plan"
	if foundUser.IsPaid {
		plan = "Pro Plan"
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"plan":              plan,
		"cube_count_limit":  foundUser.CubeCountLimit,
		"image_uploads":     foundUser.ImageUploads,
		"max_image_uploads": foundUser.MaxImageUploads,
		"username":          foundUser.Username,
		"email":             foundUser.Email,
	})
}

// GetUserProfileFiber handles retrieving user profile with Fiber
func GetUserProfileFiber(c *fiber.Ctx) error {
	// Debugging: Log the value of c.Locals("userID") before type assertion
	fmt.Printf("c.Locals(\"userID\"): %+v\n", c.Locals("userID"))
	userIDStr := c.Locals("userID").(string)
	userID, err := strconv.ParseUint(userIDStr, 10, 64)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Invalid user ID",
		})
	}

	var user models.User
	if result := database.DB.First(&user, userID); result.Error != nil {
		if result.Error == gorm.ErrRecordNotFound {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error": "User not found",
			})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": result.Error.Error(),
		})
	}

	// Set appropriate limits based on user tier
	if user.IsPaid {
		// Pro users get unlimited image uploads (0 means unlimited)
		user.MaxImageUploads = 0
	} else {
		// Free users get limited image uploads
		if user.MaxImageUploads == 0 {
			user.MaxImageUploads = 10 // Default limit for free users
		}
	}

	// Do not expose password hash
	user.PasswordHash = ""

	return c.JSON(user)
}

// GetPaidUsersFiber handles retrieving all paid users with Fiber
func GetPaidUsersFiber(c *fiber.Ctx) error {
	var users []models.User
	if result := database.DB.Where("is_paid = ?", true).Find(&users); result.Error != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": result.Error.Error(),
		})
	}

	// Do not expose password hashes
	for i := range users {
		users[i].PasswordHash = ""
	}

	return c.JSON(users)
}
