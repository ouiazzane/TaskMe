const express = require("express");
const router = express.Router();
const { authorize } = require("../middleware/roleMiddleware");
const {
  getSettings,
  updateSettings,
} = require("../controllers/settingsController");
const { protect } = require("../middleware/authMiddleware");

// Lire mon profil
router.get("/", protect, authorize("SuperAdmin", "Coordinateur"), getSettings);

// Modifier mon profil (Sauf role)
router.put(
  "/",
  protect,
  authorize("SuperAdmin", "Coordinateur"),
  updateSettings
);

module.exports = router;
