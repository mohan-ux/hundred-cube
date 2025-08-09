package main

import (
	"fmt"
	"hundredcube-backend/config"
	"hundredcube-backend/database"
	"hundredcube-backend/handlers"
	"hundredcube-backend/middleware"
	"log"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
)

var AppConfig *config.Config

func init() {
	AppConfig = config.LoadConfig()
}

func main() {
	fmt.Println("HundredCube Backend Starting...")
	database.InitDB(AppConfig)

	// Create a new Fiber app
	app := fiber.New(fiber.Config{
		ErrorHandler: func(c *fiber.Ctx, err error) error {
			// Default 500 statuscode
			code := fiber.StatusInternalServerError
			if e, ok := err.(*fiber.Error); ok {
				code = e.Code
			}
			return c.Status(code).JSON(fiber.Map{
				"error": err.Error(),
			})
		},
	})

	// Middleware
	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins:     "http://localhost:3000",
		AllowHeaders:     "Origin, Content-Type, Accept, Authorization",
		AllowMethods:     "GET, POST, PUT, DELETE, OPTIONS",
		AllowCredentials: true,
	}))

	// API routes group
	api := app.Group("/api")

	// Public routes
	api.Post("/register", handlers.RegisterFiber)
	api.Post("/login", handlers.LoginFiber)
	api.Get("/health", healthCheck)
	api.Get("/users/paid", handlers.GetPaidUsersFiber)

	// Protected routes group
	protected := api.Group("/")
	protected.Use(middleware.JWTAuthMiddleware())

	protected.Get("/user", handlers.GetUserProfileFiber)
	protected.Get("/user/plan", handlers.GetUserPlanDetails)
	protected.Get("/cubes", handlers.GetCubesFiber)
	protected.Post("/cubes", handlers.CreateCubeFiber)
	protected.Put("/cubes", handlers.UpdateCubeFiber) // New: Update cube endpoint
	protected.Delete("/cubes/:id", handlers.DeleteCubeFiber)
	// New: image upload endpoint
	protected.Post("/cubes/upload", handlers.UploadCubeImageFiber)

	// Serve uploaded files statically
	app.Static("/uploads", "uploads")

	// Payment routes (Razorpay only)
	// Payment routes (updated for subscription handlers)
	payment := protected.Group("/payment")
	payment.Post("/place-order", handlers.CreateSubscriptionOrderHandler(database.DB))
	payment.Get("/amount/:orderID", handlers.GetAmountHandler())
	payment.Post("/verify", handlers.VerifySubscriptionPaymentHandler(database.DB))

	// Order management routes (updated for subscription handlers)
	orders := protected.Group("/orders")
	orders.Get("/", handlers.GetSubscriptionHistoryHandler(database.DB))             // Get subscription history with pagination
	orders.Get("/active", handlers.GetActiveSubscriptionHandler(database.DB))        // Check active subscription status
	orders.Post("/:orderID/cancel", handlers.CancelSubscriptionHandler(database.DB)) // Cancel a subscription

	// Start the server
	log.Fatal(app.Listen(":8080"))
}

func healthCheck(c *fiber.Ctx) error {
	return c.SendString("Backend is healthy!")
}
