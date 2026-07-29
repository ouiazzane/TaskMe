const express = require("express");
const router = express.Router();
const {
  createTask,
  getTasks,
  respondToTask,
  updateTask,
  getTaskById,
  deleteTask,
  removeAuditorFromTask,
} = require("../controllers/taskController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const upload = require("../config/multer");

// 1. Création: Ghir Admin/Coord li 3ndhom l-7e9
router.post(
  "/",
  protect,
  authorize("SuperAdmin", "Coordinateur"), // <--- Zidna l-barrage hna
  upload.single("fichier"),
  createTask,
);

// 2. Voir les tâches: Kolchi ychouf (hit Auditeur khasso ychouf tâches dyalo)
router.get("/", protect, getTasks);
router.put(
  "/remove-auditor",
  protect,
  authorize("SuperAdmin", "Coordinateur"),
  removeAuditorFromTask,
);
// 3. Get One (BY ID)
router.get("/:id", protect, getTaskById);
// 4. Route modification (Ghir Admin/Coord)
router.put(
  "/:id",
  protect,
  authorize("SuperAdmin", "Coordinateur"),
  upload.single("fichier"), // <-- HADA DAROURI BACH TQRA FORMDATA
  updateTask,
);

// 5. DELETE (Admin/Coord)
router.delete(
  "/:id",
  protect,
  authorize("SuperAdmin", "Coordinateur"),
  deleteTask,
);
// 6. Répondre: Kolchi (Auditeur khasso yjaweb)
router.put("/:id/respond", protect, respondToTask);

module.exports = router;
