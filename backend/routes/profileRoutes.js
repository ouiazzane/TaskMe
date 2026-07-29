const express = require("express");
const router = express.Router();
const {
  getMyProfile,
  updateProfile,
} = require("../controllers/profileController");
const { protect } = require("../middleware/authMiddleware");

// Lire mon profil
router.get("/", protect, getMyProfile);

// Modifier mon profil (Sauf role)
router.put("/", protect, updateProfile);

module.exports = router;
