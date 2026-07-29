const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const upload = require("../config/multer");

const {
  getChannels,
  createChannel,
  deleteChannel,
  updateChannel
} = require("../controllers/channelController");
const {
  sendMessage,
  uploadFile,
  getMessages,
  markMessagesRead,
  deleteMessage,
} = require("../controllers/chatController");

// 🔥 1. ROUTES SPÉCIFIQUES (LFO9)
router.get("/channels", protect, getChannels); // <--- HADI HIYA L-MOHIMMA
router.post("/channels", protect, createChannel);
router.put('/channels/:id', protect, updateChannel);
router.delete("/channels/:id", protect, deleteChannel);

// 2. Actions Chat
router.post("/text", protect, sendMessage);
router.post("/file", protect, upload.single("file"), uploadFile);
router.put("/read", protect, markMessagesRead);

// 🔥 3. ROUTES DYNAMIQUES (LTA7T GA3)
router.get("/:contextId", protect, getMessages); // <--- HADI HIA L-LKHRA
router.delete("/:id", protect, deleteMessage);

module.exports = router;
