const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  content: { type: String },

  // Cas 1 : Message lié à une Tâche (Priorité 1)
  task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },

  // 🔥 CAS 2 : Message lié à un Salon (Priorité 2 - Si pas de tâche)
  // ex: 'general', 'finance', 'it'
  channel: { type: String, default: "general" },

  type: {
    type: String,
    enum: ["text", "audio", "image", "file"],
    default: "text",
  },
  fileUrl: { type: String },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Message", messageSchema);
