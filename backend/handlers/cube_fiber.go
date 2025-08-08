package handlers

import (
	"fmt"
	"strconv"

	"github.com/gofiber/fiber/v2"

	"hundredcube-backend/database"
	"hundredcube-backend/models"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// CreateCubeRequestFiber matches the new cube schema
type CreateCubeRequestFiber struct {
	Position    int    `json:"position"`
	ContentType string `json:"content_type"`
	ContentData string `json:"content_data"`
	Caption     string `json:"caption"`
}

// CreateCubeFiber handles cube creation with Fiber
func CreateCubeFiber(c *fiber.Ctx) error {
	userIDStr := c.Locals("userID").(string)
	userID, err := strconv.ParseUint(userIDStr, 10, 64)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Invalid user ID",
		})
	}

	var user models.User
	if result := database.DB.First(&user, userID); result.Error != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "User not found",
		})
	}

	// Check cube limit
	var cubeCount int64
	database.DB.Model(&models.Cube{}).Where("user_id = ?", userID).Count(&cubeCount)
	if cubeCount >= int64(user.CubeCountLimit) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
			"error": fmt.Sprintf("Cube limit (%d) reached", user.CubeCountLimit),
		})
	}

	var req CreateCubeRequestFiber
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	// Enforce image upload limit if uploading an image
	if req.ContentType == "image" {
		var imageCount int64
		database.DB.Model(&models.Cube{}).Where("user_id = ? AND content_type = ?", userID, "image").Count(&imageCount)
		if user.MaxImageUploads > 0 && imageCount >= int64(user.MaxImageUploads) {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"error": fmt.Sprintf("Image upload limit (%d) reached", user.MaxImageUploads),
			})
		}
	}

	cube := models.Cube{
		UserID:      uint(userID),
		Position:    req.Position,
		ContentType: req.ContentType,
		ContentData: req.ContentData,
		Caption:     req.Caption,
	}

	if result := database.DB.Create(&cube); result.Error != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": result.Error.Error(),
		})
	}

	return c.Status(fiber.StatusCreated).JSON(cube)
}

// DeleteCubeFiber handles cube deletion with Fiber
func DeleteCubeFiber(c *fiber.Ctx) error {
	userIDStr := c.Locals("userID").(string)
	userID, err := strconv.ParseUint(userIDStr, 10, 64)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Invalid user ID",
		})
	}

	id, err := strconv.ParseUint(c.Params("id"), 10, 64)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Invalid cube ID",
		})
	}

	// Ensure the user owns the cube
	result := database.DB.Where("id = ? AND user_id = ?", id, userID).Delete(&models.Cube{})
	if result.Error != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": result.Error.Error(),
		})
	}

	if result.RowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "Cube not found or not owned by user",
		})
	}

	return c.SendStatus(fiber.StatusNoContent)
}

// GetCubesFiber handles retrieving all cubes for a user with Fiber
func GetCubesFiber(c *fiber.Ctx) error {
	userIDStr := c.Locals("userID").(string)
	userID, err := strconv.ParseUint(userIDStr, 10, 64)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Invalid user ID",
		})
	}

	var cubes []models.Cube
	if result := database.DB.Where("user_id = ?", userID).Find(&cubes); result.Error != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": result.Error.Error(),
		})
	}

	return c.JSON(cubes)
}

// UploadCubeImageFiber handles image uploads for cubes
func UploadCubeImageFiber(c *fiber.Ctx) error {
	userIDStr := c.Locals("userID").(string)
	userID, err := strconv.ParseUint(userIDStr, 10, 64)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Invalid user ID",
		})
	}

	var user models.User
	if result := database.DB.First(&user, userID); result.Error != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "User not found",
		})
	}

	// Enforce image upload limit
	var imageCount int64
	database.DB.Model(&models.Cube{}).Where("user_id = ? AND content_type = ?", userID, "image").Count(&imageCount)
	if user.MaxImageUploads > 0 && imageCount >= int64(user.MaxImageUploads) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
			"error": "Image upload limit reached",
		})
	}

	fileHeader, err := c.FormFile("image")
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "No image file provided",
		})
	}

	// Validate file type (allow only images)
	if !strings.HasPrefix(fileHeader.Header.Get("Content-Type"), "image/") {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Invalid file type. Only images are allowed.",
		})
	}

	// Validate file size (e.g., max 5MB)
	const maxFileSize = 5 * 1024 * 1024
	if fileHeader.Size > maxFileSize {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "File too large. Max size is 5MB.",
		})
	}

	// Save file to uploads directory
	uploadDir := "uploads"
	if _, err := os.Stat(uploadDir); os.IsNotExist(err) {
		os.MkdirAll(uploadDir, 0755)
	}

	ext := filepath.Ext(fileHeader.Filename)
	filename := fmt.Sprintf("cubeimg_%d_%d%s", userID, time.Now().UnixNano(), ext)
	filePath := filepath.Join(uploadDir, filename)

	fmt.Printf("Saving file to: %s\n", filePath)

	if err := c.SaveFile(fileHeader, filePath); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Failed to save file",
		})
	}

	fmt.Printf("File saved successfully. Returning path: /uploads/%s\n", filename)

	// Update user's image upload count
	user.ImageUploads++
	if result := database.DB.Save(&user); result.Error != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Failed to update user image count",
		})
	}

	// Return the relative path for frontend usage (e.g., /uploads/filename)
	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"file_path": "/uploads/" + filename,
	})
}
