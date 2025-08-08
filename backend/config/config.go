package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	DatabaseURL         string
	JWTSecret           string
	PolarAccessToken    string
	PolarProductPriceID string
	PolarWebhookSecret  string
	FrontendURL         string
}

func LoadConfig() *Config {
	err := godotenv.Load()
	if err != nil {
		log.Println("No .env file found, loading from environment variables")
	}

	return &Config{
		DatabaseURL:         getEnv("DATABASE_URL", "user:password@tcp(127.0.0.1:3306)/hundredcube?charset=utf8mb4&parseTime=True&loc=Local"),
		JWTSecret:           getEnv("JWT_SECRET", "supersecretjwtkey"),
		PolarAccessToken:    getEnv("POLAR_ACCESS_TOKEN", ""),
		PolarProductPriceID: getEnv("POLAR_PRODUCT_PRICE_ID", ""),
		PolarWebhookSecret:  getEnv("POLAR_WEBHOOK_SECRET", ""),
		FrontendURL:         getEnv("FRONTEND_URL", "http://localhost:3000"),
	}
}

func getEnv(key string, defaultValue string) string {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	return value
}
