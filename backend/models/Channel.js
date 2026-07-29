const mongoose = require("mongoose");

const channelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    description: { type: String },
    isDefault: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // --- 🔥 AJOUTS (الإضافات) 🔥 ---
    type: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },
    // لائحة التخصصات المسموح لها (Automatique)
    allowedSpecialites: [{ type: String }],
    // لائحة الأشخاص المسموح لهم استثناءً (Manuel)
    allowedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Channel", channelSchema);
