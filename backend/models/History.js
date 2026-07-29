const mongoose = require("mongoose");

const historySchema = new mongoose.Schema({
  action: { type: String, required: true }, // ex: "Affectation Task X"
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // Chkun darha
  target: { type: String }, // ex: "Tâche Audit Finance"
  details: { type: String }, // ex: "Validé par Admin via IA"
  date: { type: Date, default: Date.now },
});

module.exports = mongoose.model("History", historySchema);
