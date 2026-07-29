const Task = require("../models/Task");
const User = require("../models/User");

const getDashboardStats = async (req, res) => {
  try {
    // 1. Récupération de l'année
    const year = parseInt(req.query.year) || new Date().getFullYear();

    // 2. Bornes de l'année
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31, 23, 59, 59);

    const dateFilter = {
      date_debut: { $gte: startDate, $lte: endDate },
    };

    // --- 🔥 LA CORRECTION EST ICI : UNE SEULE SOURCE DE VÉRITÉ 🔥 ---
    // On récupère TOUTES les tâches d'un coup avec les utilisateurs
    const allTasks = await Task.find(dateFilter).populate(
      "assignedTo",
      "nom email role",
    );

    // Initialisation des compteurs
    let totalGlobalHours = 0;
    let totalTasks = allTasks.length;
    let statsByStatus = {};
    let statsRemuneration = { payees: 0, benevoles: 0 };

    // Map pour stocker les stats par auditeur
    const auditorsMap = {};

    // FONCTION DE CALCUL (1 Jour = 8 Heures, Inclusive)
    const calculateTaskDuration = (t) => {
      if (!t.date_debut || !t.date_fin) return 0;

      const start = new Date(t.date_debut);
      const end = new Date(t.date_fin);

      const utc1 = Date.UTC(
        start.getFullYear(),
        start.getMonth(),
        start.getDate(),
      );
      const utc2 = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());

      const diffMs = utc2 - utc1;

      const daysDiff = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      const totalDays = daysDiff + 1;
      return totalDays * 8;
    };

    // --- BOUCLE UNIQUE (Performance & Précision) ---
    allTasks.forEach((task) => {
      // 1. Calcul Durée Exacte
      const duration = calculateTaskDuration(task);

      // 2. Ajout au Global (Durée de la mission elle-même)
      if (task.status === "Terminé") {
        totalGlobalHours += duration;
      }

      // 3. Stats Status
      statsByStatus[task.status] = (statsByStatus[task.status] || 0) + 1;

      // 4. Stats Rémunération
      if (task.remuneree) statsRemuneration.payees++;
      else statsRemuneration.benevoles++;

      // 5. Distribution aux Auditeurs
      if (task.assignedTo && task.assignedTo.length > 0) {
        task.assignedTo.forEach((user) => {
          // On initialise si l'auditeur n'est pas encore dans la liste
          if (!auditorsMap[user._id]) {
            auditorsMap[user._id] = {
              _id: user._id,
              nom: user.nom,
              totalMissions: 0,
              missionsPayees: 0,
              totalHours: 0,
            };
          }

          // On incrémente ses stats
          auditorsMap[user._id].totalMissions += 1;
          if (task.status === "Terminé") {
            auditorsMap[user._id].totalHours += duration;
          }

          if (task.remuneree) {
            auditorsMap[user._id].missionsPayees += 1;
          }
        });
      }
    });

    // --- FORMATAGE DES DONNÉES POUR LE FRONTEND ---

    // Transformer le Map en Array trié
    const equityStats = Object.values(auditorsMap)
      .map((auditor) => ({
        ...auditor,
        totalHours: Math.round(auditor.totalHours * 10) / 10, // Arrondi 1 décimale
        equityRatio:
          auditor.totalMissions > 0
            ? auditor.missionsPayees / auditor.totalMissions
            : 0,
      }))
      .sort((a, b) => b.totalMissions - a.totalMissions); // Trier par nombre de missions

    // Transformer statsByStatus pour Recharts
    const tasksByStatus = Object.keys(statsByStatus).map((key) => ({
      _id: key,
      count: statsByStatus[key],
    }));

    // Transformer statsRemuneration pour Recharts
    const remunerationArray = [
      { _id: true, count: statsRemuneration.payees },
      { _id: false, count: statsRemuneration.benevoles },
    ];

    res.json({
      totalTasks,
      totalGlobalHours: Math.round(totalGlobalHours),
      tasksByStatus,
      remunerationStats: remunerationArray,
      equityStats,
    });
  } catch (error) {
    console.error("Erreur Dashboard:", error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getDashboardStats };
