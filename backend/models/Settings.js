const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    // Paramètres IA
    max_missions_simultanees: { type: Number, default: 3 },
    poids_specialite: { type: Number, default: 50 },
    poids_diplome: { type: Number, default: 30 },
    poids_historique: { type: Number, default: 20 },
    maintenance_mode: { type: Boolean, default: false }, // <--- هادي هي المهمة
  },
  { timestamps: true }
);

module.exports = mongoose.model("Settings", settingsSchema);
