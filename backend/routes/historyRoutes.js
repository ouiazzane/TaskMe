const express = require("express");
const router = express.Router();
const {
  getGlobalHistory,
  getMyHistory,
  deleteLog,
  clearHistory,
} = require("../controllers/historyController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// Admin & Coordinateur : Voient tout
router.get(
  "/",
  protect,
  authorize("SuperAdmin", "Coordinateur"),
  getGlobalHistory
);

// Auditeur : Voit le sien
router.get("/my", protect, getMyHistory);

// 🔥 NOUVELLES ROUTES
router.delete("/:id", protect, deleteLog); // Supprimer un seul
router.delete("/", protect, clearHistory); // Tout vider

module.exports = router;
