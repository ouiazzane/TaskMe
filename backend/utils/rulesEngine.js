const Task = require("../models/Task");

// 1. DÉTECTION CHEVAUCHEMENTS
const checkChevauchement = async (userId, dateDebut, dateFin) => {
  const conflit = await Task.findOne({
    assignedTo: { $in: [userId] }, // Check dans tableau
    status: { $in: ["Affecté", "Accepté"] },
    $or: [{ date_debut: { $lte: dateFin }, date_fin: { $gte: dateDebut } }],
  });
  return !!conflit;
};

// 3. SPÉCIALITÉ
const checkSpecialite = (task, user) => {
  if (!user.specialite) return false;
  // Nettoyage des strings pour éviter les erreurs d'espaces
  const userSpe = user.specialite.trim().toLowerCase();
  const taskSpes = task.specialites.map((s) => s.trim().toLowerCase());

  if (task.nature === "Particulière") {
    return taskSpes.includes(userSpe);
  }
  return taskSpes.some((s) => s === userSpe);
};

// 4. HISTORIQUE
const checkHistoryConflict = (task, userHistory) => {
  const memeSujet = userHistory.some((t) => t.titre === task.titre);
  const memeLieu = userHistory.some((t) => t.lieu === task.lieu);
  if (memeSujet) return { conflict: true, reason: "Redondance sujet." };
  if (memeLieu) return { conflict: true, reason: "Redondance lieu." };
  return { conflict: false };
};

// 5. COMPATIBILITÉ (Diplômes)
const checkCompatibility = (task, user) => {
  const taskKeywords = task.titre.toLowerCase().split(" ");
  const userDiplomas = user.diplomes
    ? user.diplomes.map((d) => d.toLowerCase())
    : [];
  return userDiplomas.some((diploma) =>
    taskKeywords.some(
      (keyword) => keyword.length > 3 && diploma.includes(keyword)
    )
  );
};

// 2. DÉTECTION SURCHARGE (DYNAMIQUE)
const checkSurcharge = async (userId, limit = 3) => {
  // <--- Limit variable
  const encours = await Task.countDocuments({
    assignedTo: { $in: [userId] },
    status: { $in: ["Affecté", "Accepté"] },
  });
  return encours >= limit;
};

// ⚠️ 6. LA FONCTION MANQUANTE (L'ORCHESTRATEUR CORRIGÉ)
const analyzeDeepIA = (task, user, userHistory, weights) => {
  let report = [];
  let points = 0;

  // Valeurs par défaut (Safety check) au cas où weights est undefined
  const poidsHist = weights?.poids_historique || 20;
  const poidsDip = weights?.poids_diplome || 30;
  const poidsSpe = weights?.poids_specialite || 50; // Pour le profil général

  // A. Historique
  const histCheck = checkHistoryConflict(task, userHistory);
  if (histCheck.conflict) {
    // Si conflit, on retourne 0 direct et incompatible
    return { isCompatible: false, report: [histCheck.reason], points: 0 };
  } else {
    points += poidsHist; // <--- Utilisation du paramètre
    report.push("Historique favorable (Pas de redondance).");
  }

  // B. Compatibilité Profil
  const isProfileCompatible = checkCompatibility(task, user);
  if (isProfileCompatible) {
    points += poidsDip; // <--- Utilisation du paramètre
    report.push("Diplôme compatible avec la mission.");
  } else {
    // Petit bonus si juste la spécialité matche (sans diplôme spécifique)
    points += 10;
    report.push("Profil généraliste.");
  }

  // C. Bonus Ancienneté
  if (user.date_embauche) {
    const years =
      (new Date() - new Date(user.date_embauche)) / (1000 * 60 * 60 * 24 * 365);
    points += Math.floor(years) * 2; // +2 points par année
  }

  return {
    isCompatible: true,
    report,
    points,
  };
};

module.exports = {
  checkChevauchement,
  checkSurcharge,
  checkHistoryConflict,
  checkCompatibility,
  checkSpecialite,
  analyzeDeepIA, // <--- Elle est exportée maintenant !
};
