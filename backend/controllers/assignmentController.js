const User = require("../models/User");
const Task = require("../models/Task");
const Notification = require("../models/Notification");
const { logAction } = require("./historyController");
const { getAssignmentTemplate } = require("../utils/emailTemplates");
const sendEmail = require("../utils/sendEmail");
const {
  checkSpecialite,
  analyzeDeepIA,
  checkChevauchement, // هادي هي checkDisponibilite
  checkSurcharge,
} = require("../utils/rulesEngine");

// ---------------------------------------------------------
// METHODE 5.1 : MANUEL (Affectation directe sans suggestion)
// ---------------------------------------------------------
const assignManually = async (req, res) => {
  try {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const { taskId, userId, justificatif } = req.body;

    // Support tableau ou string unique
    const userIds = Array.isArray(userId) ? userId : [userId];

    // 1. Mise à jour DB
    const task = await Task.findByIdAndUpdate(
      taskId,
      {
        $addToSet: { assignedTo: { $each: userIds } },
        status: "Affecté",
        mode_affectation: "Manuel",
        date_affectation: new Date(),
        ai_score_report: {
          rapport_systeme: "Affectation Manuelle (Bypass)",
          validation_coordinateur: justificatif || "Cas urgent",
        },
      },
      { new: true },
    )
      .populate("assignedTo")
      .populate("vehicule");

    if (!task) return res.status(404).json({ message: "Tâche introuvable" });

    // 2. Notifier
    await notifyAndEmail(req, task, userIds, justificatif, frontendUrl);

    res.json({ message: "Affectation manuelle réussie", task });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------------------------------------------------------
// METHODE 5.2 : SEMI-AUTOMATISÉ (Suggestion uniquement)
// ---------------------------------------------------------
const suggestSemiAuto = async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: "Tâche introuvable" });

    const auditeurs = await User.find({ role: "Auditeur", isActive: true });
    let candidates = [];

    for (const user of auditeurs) {
      // Filtre Spécialité
      if (!checkSpecialite(task, user)) continue;

      // Filtre Disponibilité (checkChevauchement renvoie true si occupé)
      const isOccupied = await checkChevauchement(
        user._id,
        task.date_debut,
        task.date_fin,
      );
      if (isOccupied) continue;

      candidates.push(user);
    }

    // Tri (Rémunération ou Ancienneté)
    candidates.sort((a, b) => {
      if (task.remuneree) {
        return a.nombre_taches_remunerees - b.nombre_taches_remunerees;
      } else {
        return new Date(a.date_embauche) - new Date(b.date_embauche);
      }
    });

    // ⚠️ HNA FIN KAN L-GHLAT: Ma kantsiftuch emails hna, ghir kanreddo JSON
    res.json({
      mode: "Semi-Automatisé",
      candidats: candidates,
      rapport: `${candidates.length} candidats trouvés selon les critères de base.`,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// ---------------------------------------------------------
// METHODE 5.3 : AUTOMATISÉ (IA) (Suggestion uniquement)
// ---------------------------------------------------------
const suggestAutoIA = async (req, res) => {
  try {
    const task = await Task.findById(req.body.taskId);
    if (!task) return res.status(404).json({ message: "Tâche introuvable" });

    const auditeurs = await User.find({ role: "Auditeur", isActive: true });
    let candidates = [];

    for (const user of auditeurs) {
      // 1. Filtres Bloquants
      if (!checkSpecialite(task, user)) continue;

      const isOccupied = await checkChevauchement(
        user._id,
        task.date_debut,
        task.date_fin,
      );
      if (isOccupied) continue;

      const isSurcharge = await checkSurcharge(user._id);
      if (isSurcharge) continue;

      // 2. Deep Analysis
      const history = await Task.find({
        assignedTo: user._id,
        status: "Terminé",
      });
      const { report, isCompatible, points } = analyzeDeepIA(
        task,
        user,
        history,
      );

      if (isCompatible) {
        candidates.push({ user, points, report });
      }
    }

    // 3. Tri
    candidates.sort((a, b) => b.points - a.points);

    // ⚠️ HNA TANI: Ma kantsiftuch emails hna
    const topCandidates = candidates.slice(0, 3);
    const details = topCandidates
      .map((c) => `- ${c.user.nom} (${c.points} pts)`)
      .join("\n");

    res.json({
      mode: "IA",
      candidats: topCandidates.map((c) => c.user),
      rapport:
        candidates.length === 0
          ? "🚫 Aucun profil compatible."
          : `✅ Analyse terminée.\n${details}`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------------------------------------------------------
// VALIDATION FINALE (C'est ICI qu'on envoie les emails)
// ---------------------------------------------------------
const validateAssignment = async (req, res) => {
  try {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const { taskId, userId, mode, rapport, justificatif_coordinateur } =
      req.body;

    // Support Multiple
    const userIds = Array.isArray(userId) ? userId : [userId];

    // 1. Mise à jour DB
    const task = await Task.findByIdAndUpdate(
      taskId,
      {
        $addToSet: { assignedTo: { $each: userIds } },
        status: "Affecté",
        mode_affectation: mode,
        date_affectation: new Date(),
        ai_score_report: {
          rapport_systeme: rapport,
          validation_coordinateur: justificatif_coordinateur,
        },
      },
      { new: true },
    )
      .populate("assignedTo")
      .populate("vehicule");

    // 2. Notifier
    const fullJustif = `
      <b>Analyse Système :</b><br>${rapport}<br><br>
      <b>Décision Coordinateur :</b><br>${justificatif_coordinateur || "Validé."}
    `;

    await notifyAndEmail(req, task, userIds, fullJustif, frontendUrl);

    res.json({ message: "Affectation validée avec succès", task });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ========================================================
// 🔥 HELPER: NOTIFICATION & EMAIL (DRY)
// ========================================================
const notifyAndEmail = async (req, task, userIds, justif, frontendUrl) => {
  const io = req.app.get("io");

  // Update Global
  if (io) {
    io.emit("task_updated", task);
    io.emit("history_updated");
  }

  // Rémunération
  if (task.remuneree) {
    await User.updateMany(
      { _id: { $in: userIds } },
      { $inc: { nombre_taches_remunerees: 1 } },
    );
  }

  // Boucle Users
  for (const uid of userIds) {
    const auditeur = await User.findById(uid);
    if (!auditeur) continue;

    // A. Notif Web
    const msg = `Nouvelle mission: ${task.titre}`;
    await Notification.create({ recipient: uid, message: msg, type: "Info" });
    if (io) io.to(uid.toString()).emit("new_notification", { message: msg });

    // B. Email
    const formattedDate = new Date(task.date_debut).toLocaleDateString("fr-FR");
    const formattedTime = task.heure_debut
      ? task.heure_debut.replace("/", ":")
      : "09:00";

    try {
      await sendEmail({
        email: auditeur.email,
        subject: `📅 Mission assignée : ${task.titre}`,
        html: getAssignmentTemplate(
          auditeur.nom,
          task.titre,
          task.lieu,
          formattedDate,
          formattedTime,
          frontendUrl,
          justif,
        ),
      });
    } catch (e) {
      console.error("❌ Erreur Email:", e.message);
    }
  }

  // C. Log History
  await logAction(
    req.user._id,
    "AFFECTATION VALIDÉE",
    `Tâche: ${task.titre}`,
    `Auditeurs: ${userIds.length}`,
  );
};

module.exports = {
  assignManually,
  suggestSemiAuto,
  suggestAutoIA,
  validateAssignment,
};
