const mongoose = require("mongoose");

// Définition du Schéma Tâche (Table Tasks)
const taskSchema = new mongoose.Schema(
  {
    // --- DESCRIPTION DE LA TÂCHE (Voir PDF Page 2 - 4.1) ---
    titre: {
      type: String,
      required: [true, "Le titre de la tâche est obligatoire"],
    },
    description: {
      type: String,
      // Détails supplémentaires sur la mission
    },
    type: {
      type: String,
      enum: [
        "Formateur",
        "Membre de jury",
        "Bénéficiaire",
        "Observateur",
        "Concepteur d’évaluation",
      ],
      required: true,
    },
    fichier_joint: {
      type: String,
      // URL ou chemin du fichier PDF uploadé (ex: "/uploads/tasks/mission.pdf")
    },

    // --- PLANIFICATION & LIEU ---
    date_debut: {
      type: Date,
      required: true,
    },
    date_fin: {
      type: Date,
      required: true,
    },
    // 🔥 AJOUT: Heure exacte
    heure_debut: { type: String, required: true }, // ex: "09:00"
    heure_fin: { type: String, required: true }, // ex: "17:00"
    lieu: {
      type: String,
      // ex: "Rabat", "Direction Meknès-Errachidia"
    },

    // --- CRITÈRES & RESSOURCES (Pour l'Algorithme) ---
    remuneree: {
      type: Boolean,
      default: false, // Par défaut, non rémunérée
    },
    vehicule_necessaire: {
      type: Boolean,
      default: false,
    },
    attribution_vehicule: {
      type: String,
      enum: ["Individuelle", "Partagée"],
      default: "Individuelle",
    },
    vehicule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },
    nombre_places: {
      type: Number,
      default: 1, // Combien d'auditeurs pour cette tâche ?
    },
    nature: {
      type: String,
      enum: ["Commune", "Particulière"],
      default: "Particulière",
      required: true,
    },

    // Spécialités concernées (Array of Strings)
    // Hit ila kant "Commune", t9der tkon bin "Finance" et "Planification"
    specialites: [
      {
        type: String,
        required: true,
      },
    ],
    grade_requis: {
      type: String,
      // ex: "A" (Seul un Grade A peut faire cette tâche)
    },

    // --- SYSTÈME D'AFFECTATION (Le Cœur du Projet) ---
    status: {
      type: String,
      enum: ["En Attente", "Affecté", "Accepté", "Refusé", "Terminé"],
      default: "En Attente", // État initial
    },
    assignedTo: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User", // Lien vers la table 'User'
        default: null, // Vide au début
      },
    ],
    // 🔥 NOUVEAU : Suivi des réponses individuelles
    responses: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        status: {
          type: String,
          enum: ["En Attente", "Accepté", "Refusé", "Retiré", "Terminé"],
          default: "En Attente",
        },
        motif: { type: String }, // Justification refus
        date: { type: Date, default: Date.now },
      },
    ],

    status: {
      type: String,
      enum: ["En Attente", "Affecté", "Accepté", "Refusé", "Terminé"],
      default: "En Attente",
    },
    delegatedFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      // Si User A délègue à User B, on garde l'ID de A ici pour la traçabilité
    },

    // --- TRAÇABILITÉ & IA (Voir PDF Page 3 - Section 5) ---
    mode_affectation: {
      type: String,
      enum: ["Manuel", "Semi-Auto", "IA"],
      default: "Manuel",
    },
    date_affectation: {
      type: Date,
      // Date exacte où l'admin a cliqué sur "Affecter"
      // Utilisé par le CronJob pour vérifier le délai de 24h
    },
    motif_refus: {
      type: String,
      // Obligatoire si le statut passe à "Refusé"
    },
    ai_score_report: {
      type: Object,
      // Optionnel: Stocker pourquoi l'IA a choisi cet auditeur (ex: {score: 85, raison: "Diplôme compatible"})
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  },
);

module.exports = mongoose.model("Task", taskSchema);
