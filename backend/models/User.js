const mongoose = require("mongoose");

// Définition du Schéma Utilisateur (Table Users)
const userSchema = new mongoose.Schema(
  {
    // --- INFORMATIONS DE BASE (Asasiya) ---
    nom: {
      type: String,
      required: [true, "Le nom est obligatoire"],
    },
    email: {
      type: String,
      required: [true, "L'email est obligatoire"],
      unique: true, // Ma3mr l-email yt3awd
      lowercase: true, // Toujours minuscule
    },
    tel: {
      type: String,
      required: [true, "Le numéro de téléphone est obligatoire"],
    },
    password: {
      type: String,
      required: [true, "Le mot de passe est obligatoire"],
    },

    // --- GESTION DES RÔLES (Voir PDF Page 1 - 2.1) ---
    role: {
      type: String,
      enum: ["SuperAdmin", "Coordinateur", "Auditeur"],
      default: "Auditeur", // Par défaut, ay wahd jdid hwa auditeur
    },

    // --- SPÉCIFIQUE AUX AUDITEURS (Voir PDF Page 1 - 2.2 & 2.3) ---
    // Hado ghadi ykono NULL ila kan l-user Admin
    grade: {
      type: String,
      enum: ["A", "B", "C", null], // Les 3 grades possibles
      default: null,
    },
    specialite: {
      type: String,
      // ex: "Pédagogique", "Financier", "Planification"
      default: null,
    },
    diplomes: [
      {
        type: String,
        // Liste des diplômes (ex: ["Master Finance", "Certificat Audit"])
        // Mohim bzaf bach l'IA t-calculer le score de compétence
      },
    ],
    // Zid had champ f User Schema
    date_embauche: { type: Date, default: Date.now }, // Pour l'ancienneté
    nombre_taches_remunerees: { type: Number, default: 0 }, // Pour l'équité rémunération

    // --- SÉCURITÉ & ÉTAT DU COMPTE ---
    mustChangePassword: {
      type: Boolean,
      default: true,
      // TRUE = L'utilisateur doit changer son mot de passe à la première connexion (Sécurité)
    },
    isActive: {
      type: Boolean,
      default: true,
      // TRUE = Compte actif. FALSE = Compte bloqué (Au lieu de supprimer)
    },
    // --- CHAMPS POUR RESET PASSWORD ---
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  {
    timestamps: true, // Ajoute auto: createdAt (date création) et updatedAt (date modif)
  }
);

module.exports = mongoose.model("User", userSchema);
