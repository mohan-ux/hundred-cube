package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"

	"github.com/gorilla/mux"

	"hundredcube-backend/database"
	"hundredcube-backend/middleware"
	"hundredcube-backend/models"
)

type CreateCubeRequest struct {
	Position    int    `json:"position"`
	ContentType string `json:"content_type"`
	ContentData string `json:"content_data"`
	Caption     string `json:"caption"`
}

func CreateCube(w http.ResponseWriter, r *http.Request) {
	userIDStr := r.Context().Value(middleware.UserContextKey).(string)
	userID, err := strconv.ParseUint(userIDStr, 10, 64)
	if err != nil {
		http.Error(w, "Invalid user ID", http.StatusInternalServerError)
		return
	}

	var user models.User
	if result := database.DB.First(&user, userID); result.Error != nil {
		http.Error(w, "User not found", http.StatusNotFound)
		return
	}

	// Check cube limit
	var cubeCount int64
	database.DB.Model(&models.Cube{}).Where("user_id = ?", userID).Count(&cubeCount)
	if cubeCount >= int64(user.CubeCountLimit) {
		http.Error(w, fmt.Sprintf("Cube limit (%d) reached", user.CubeCountLimit), http.StatusForbidden)
		return
	}

	var req CreateCubeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Enforce image upload limit if uploading an image
	if req.ContentType == "image" {
		var imageCount int64
		database.DB.Model(&models.Cube{}).Where("user_id = ? AND content_type = ?", userID, "image").Count(&imageCount)
		if user.MaxImageUploads > 0 && imageCount >= int64(user.MaxImageUploads) {
			http.Error(w, fmt.Sprintf("Image upload limit (%d) reached", user.MaxImageUploads), http.StatusForbidden)
			return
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
		http.Error(w, result.Error.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(cube)
}

func DeleteCube(w http.ResponseWriter, r *http.Request) {
	userIDStr := r.Context().Value(middleware.UserContextKey).(string)
	userID, err := strconv.ParseUint(userIDStr, 10, 64)
	if err != nil {
		http.Error(w, "Invalid user ID", http.StatusInternalServerError)
		return
	}

	vars := mux.Vars(r)
	idStr := vars["id"]
	id, err := strconv.ParseUint(idStr, 10, 64)
	if err != nil {
		http.Error(w, "Invalid cube ID", http.StatusBadRequest)
		return
	}

	// Ensure the user owns the cube
	result := database.DB.Where("id = ? AND user_id = ?", id, userID).Delete(&models.Cube{})
	if result.Error != nil {
		http.Error(w, result.Error.Error(), http.StatusInternalServerError)
		return
	}

	if result.RowsAffected == 0 {
		http.Error(w, "Cube not found or not owned by user", http.StatusNotFound)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func GetCubes(w http.ResponseWriter, r *http.Request) {
	userIDStr := r.Context().Value(middleware.UserContextKey).(string)
	userID, err := strconv.ParseUint(userIDStr, 10, 64)
	if err != nil {
		http.Error(w, "Invalid user ID", http.StatusInternalServerError)
		return
	}

	var cubes []models.Cube
	if result := database.DB.Where("user_id = ?", userID).Find(&cubes); result.Error != nil {
		http.Error(w, result.Error.Error(), http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(cubes)
}
