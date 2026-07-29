const History = require("../models/History");
const Task = require("../models/Task");

// Helper pour construire la query date
const buildDateQuery = (query, year, dateFrom, dateTo) => {
  if (dateFrom || dateTo) {
    query.date = {};
    if (dateFrom) query.date.$gte = new Date(dateFrom);
    if (dateTo)
      query.date.$lte = new Date(new Date(dateTo).setHours(23, 59, 59)); // Fin de journée
  } else if (year) {
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31, 23, 59, 59);
    query.date = { $gte: startDate, $lte: endDate };
  }
  return query;
};

// Helper: Log
const logAction = async (userId, action, target, details) => {
  try {
    await History.create({
      user: userId,
      action: action || "Action",
      target: target || "Système",
      details: details || "",
      date: new Date(),
    });
  } catch (err) {
    console.error("History Log Error:", err.message);
  }
};

// Helper: Calcul Durée (Avec protection contre les valeurs manquantes)
const calculateDuration = (t) => {
  if (!t.date_debut || !t.date_fin) return 0;

  const start = new Date(t.date_debut);
  const end = new Date(t.date_fin);

  const utc1 = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utc2 = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());

  const diffMs = utc2 - utc1;

  const daysDiff = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const totalDays = daysDiff + 1;
  return totalDays * 8;
};

// 1. GLOBAL
const getGlobalHistory = async (req, res) => {
  try {
    const { year, dateFrom, dateTo } = req.query;
    let filter = buildDateQuery({}, year, dateFrom, dateTo);

    const logs = await History.find(filter)
      .populate("user", "nom role email")
      .sort({ date: -1 });

    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. AUDITEUR HISTORY
const getMyHistory = async (req, res) => {
  try {
    const { year, dateFrom, dateTo } = req.query;

    // 1. Init Filtres
    let logFilter = { user: req.user._id };
    let taskFilter = { assignedTo: req.user._id, status: "Terminé" };

    // 2. Construire la plage de date
    let dateQuery = {};

    if (dateFrom || dateTo) {
      // Cas A: Dates Spécifiques
      if (dateFrom) dateQuery.$gte = new Date(dateFrom);
      if (dateTo)
        dateQuery.$lte = new Date(new Date(dateTo).setHours(23, 59, 59));
    } else if (year) {
      // Cas B: Année Complète
      const start = new Date(year, 0, 1);
      const end = new Date(year, 11, 31, 23, 59, 59);
      dateQuery = { $gte: start, $lte: end };
    }

    // 3. Appliquer la date aux filtres si elle existe
    // (Vérifier si l'objet dateQuery n'est pas vide)
    if (Object.keys(dateQuery).length > 0) {
      logFilter.date = dateQuery;
      taskFilter.date_debut = dateQuery;
    }

    // 4. Fetch Logs
    const logs = await History.find(logFilter)
      .populate("user", "nom role email") // <--- Bach tban smya dyal l-auditeur ila bghitiha
      .sort({ date: -1 });

    // 5. Fetch Tasks pour Stats
    const myTasks = await Task.find(taskFilter);

    // 6. Calcul Heures
    let totalHours = 0;
    myTasks.forEach((t) => {
      totalHours += calculateDuration(t);
    });

    res.json({
      logs,
      stats: {
        completedTasks: myTasks.length,
        totalHours: Math.round(totalHours),
      },
    });
  } catch (error) {
    console.error("Erreur MyHistory:", error);
    res.status(500).json({ message: error.message });
  }
};

// 3. DELETE LOG
const deleteLog = async (req, res) => {
  try {
    const log = await History.findById(req.params.id);
    if (!log) return res.status(404).json({ message: "Introuvable" });

    if (
      req.user.role !== "SuperAdmin" &&
      req.user.role !== "Coordinateur" &&
      log.user.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Non autorisé" });
    }

    await log.deleteOne();
    res.json({ message: "Supprimé" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. CLEAR HISTORY
const clearHistory = async (req, res) => {
  try {
    if (req.user.role === "SuperAdmin" || req.user.role === "Coordinateur") {
      await History.deleteMany({});
    } else {
      await History.deleteMany({ user: req.user._id });
    }
    res.json({ message: "Vidé" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  logAction,
  getGlobalHistory,
  getMyHistory,
  deleteLog,
  clearHistory,
};
