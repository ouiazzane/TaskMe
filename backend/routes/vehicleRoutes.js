const express = require("express");
const router = express.Router();
const {
  addVehicle,
  getVehicles,
  updateVehicle,
  deleteVehicle, // <--- Import Jdid
} = require("../controllers/vehicleController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// Public (pour les auditeurs qui veulent voir) ou Protégé
router.get("/", protect, getVehicles);

// Admin & Coordinateur seulement
router.post("/", protect, authorize("SuperAdmin", "Coordinateur"), addVehicle);
router.put(
  "/:id",
  protect,
  authorize("SuperAdmin", "Coordinateur"),
  updateVehicle
);
router.delete(
  "/:id",
  protect,
  authorize("SuperAdmin", "Coordinateur"),
  deleteVehicle
); 

module.exports = router;
