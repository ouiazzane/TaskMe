const express = require("express");
const router = express.Router();
const {
  assignManually,
  suggestSemiAuto,
  suggestAutoIA,
  validateAssignment,
} = require("../controllers/assignmentController");
const { protect } = require("../middleware/authMiddleware");

router.post("/manual", protect, assignManually);
router.get("/semi-auto/:taskId", protect, suggestSemiAuto);
router.post("/auto-ia", protect, suggestAutoIA);
router.post("/validate", protect, validateAssignment);

module.exports = router;
