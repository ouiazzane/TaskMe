const express = require("express");
const router = express.Router();
const {
  loginUser,
  logoutUser,
  forgotPassword,
  resetPassword,
  changeInitialPassword,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// Login
router.post("/login", loginUser);

// Logout
router.post("/logout", logoutUser);
// Mot de passe oublié (Public - pas besoin de token)
router.post("/forgot-password", forgotPassword);

// Reset password avec le token (Public)
router.put("/reset-password/:resetToken", resetPassword);

// Change Initial Password (Protégé)
router.put("/change-initial-password", protect, changeInitialPassword);

module.exports = router;
