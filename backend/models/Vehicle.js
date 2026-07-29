const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
  {
    matricule: { type: String, required: true, unique: true },
    marque: { type: String, required: true }, // ex: Dacia, Renault
    modele: { type: String }, // ex: Logan
    disponible: { type: Boolean, default: true },
    etat: {
      type: String,
      enum: ["Bon", "Panne", "Maintenance"],
      default: "Bon",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Vehicle", vehicleSchema);
