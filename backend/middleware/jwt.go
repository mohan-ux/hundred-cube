package middleware

import (
	"github.com/gofiber/fiber/v2"
	jwtware "github.com/gofiber/jwt/v2"
	"github.com/golang-jwt/jwt/v4"

	"hundredcube-backend/config"
)

const UserContextKey = "userID"

// JWTAuthMiddleware authenticates the JWT and sets userID
func JWTAuthMiddleware() fiber.Handler {
	return jwtware.New(jwtware.Config{
		SigningKey: []byte(config.LoadConfig().JWTSecret),
		SuccessHandler: func(c *fiber.Ctx) error {
			// Extract the token from context
			userToken, ok := c.Locals("user").(*jwt.Token)
			if !ok || userToken == nil {
				return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
					"error": "Invalid or missing token in context",
				})
			}

			// Handle both RegisteredClaims and MapClaims
			var userID string

			switch claims := userToken.Claims.(type) {
			case *jwt.RegisteredClaims:
				userID = claims.Subject
			case jwt.MapClaims:
				if sub, ok := claims["sub"].(string); ok {
					userID = sub
				}
			default:
				return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
					"error": "Invalid token claims type",
				})
			}

			if userID == "" {
				return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
					"error": "Token subject is missing or invalid",
				})
			}

			// Set userID in context
			c.Locals(UserContextKey, userID)
			return c.Next()
		},
		ErrorHandler: func(c *fiber.Ctx, err error) error {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error":   "Unauthorized",
				"message": err.Error(),
			})
		},
	})
}

// GetUserID extracts user ID from context
func GetUserID(c *fiber.Ctx) string {
	if val := c.Locals(UserContextKey); val != nil {
		if id, ok := val.(string); ok {
			return id
		}
	}
	return ""
}
