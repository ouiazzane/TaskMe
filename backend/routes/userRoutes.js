const express = require("express");
const router = express.Router();

// Importer les controllers
const {
  createUser,
  getAllUsers,
  updateUserRole,
  updateUser,
  deleteUser,
} = require("../controllers/userController");
const { loginUser } = require("../controllers/authController");
const { authorize } = require("../middleware/roleMiddleware");
const { protect } = require("../middleware/authMiddleware");

// 1. Lire tous les users (SuperAdmin & Coordinateur & Auditeur ?)
router.get("/", protect, authorize("SuperAdmin", "Coordinateur", "Auditeur"), getAllUsers);

// 1. Créer User (SuperAdmin & Coordinateur)
router.post("/", protect, authorize("SuperAdmin", "Coordinateur"), createUser);

// 2. Changer Role (SuperAdmin Seulement)
router.put("/:id/role", protect, authorize("SuperAdmin"), updateUserRole);

// 3. Modifier User (SuperAdmin Seulement) - ex: Changer Grade/Spécialité
router.put("/:id", protect, authorize("SuperAdmin"), updateUser);

// 4. Supprimer User (SuperAdmin Seulement)
router.delete("/:id", protect, authorize("SuperAdmin"), deleteUser);

module.exports = router;
