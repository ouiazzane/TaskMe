const Task = require("../models/Task");
const Notification = require("../models/Notification");
const User = require("../models/User");
const Vehicle = require("../models/Vehicle");
const {
  getNewTaskAlertTemplate,
  getAssignmentTemplate,
} = require("../utils/emailTemplates");
const sendEmail = require("../utils/sendEmail");
const { logAction } = require("./historyController");

// Helper pour bien remplir les données (DRY - Don't Repeat Yourself)
const populateTask = async (taskId) => {
  return await Task.findById(taskId)
    .populate("assignedTo", "nom email role grade")
    .populate("vehicule")
    .populate({
      path: "responses.user",
      select: "nom email role", // <-- HADI LI KANT NAQSA F REFRESH
    });
};

// 1. CRÉATION (AVEC AUTO-VÉHICULE)
const createTask = async (req, res) => {
  try {
    console.log("🏁 [Backend] Reçu demande Création Tâche");

    // 1. Nettoyage des données
    const cleanBody = {};
    Object.keys(req.body).forEach((key) => {
      if (req.body[key] === "" || req.body[key] === "null") {
        cleanBody[key] = undefined;
      } else {
        cleanBody[key] = req.body[key];
      }
    });

    const {
      titre,
      description,
      type,
      date_debut,
      date_fin,
      heure_debut,
      heure_fin,
      nature,
      remuneree,
      vehicule_necessaire,
      attribution_vehicule,
      nombre_places,
    } = cleanBody;

    const lieu = cleanBody.lieu || "Non spécifié";
    const grade_requis = cleanBody.grade_requis || null;

    // Traitement Spécialités
    let specialites = req.body.specialites;
    if (typeof specialites === "string") {
      specialites = specialites
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s !== "");
    }

    // Validation Nature
    if (nature === "Particulière" && specialites.length !== 1) {
      return res.status(400).json({
        message:
          "Une tâche 'Particulière' doit avoir EXACTEMENT UNE spécialité.",
      });
    }
    if (nature === "Commune" && specialites.length < 2) {
      return res.status(400).json({
        message: "Une tâche 'Commune' doit avoir AU MOINS DEUX spécialités.",
      });
    }

    // =========================================================
    // 🔥 LOGIQUE VÉHICULE AUTOMATIQUE 🔥
    // =========================================================
    let selectedVehicleId = null;
    const isVehiculeReq = vehicule_necessaire === "true";

    // Ila khtar Admin vehicule byeddo
    if (isVehiculeReq && cleanBody.vehicule) {
      selectedVehicleId = cleanBody.vehicule;
      await Vehicle.findByIdAndUpdate(selectedVehicleId, { disponible: false });
    }
    // Ila khtar Automatique (cleanBody.vehicule vide)
    else if (isVehiculeReq && !cleanBody.vehicule) {
      console.log("🚗 Recherche véhicule automatique...");

      // SCÉNARIO A : PARTAGÉE (COVOITURAGE)
      if (attribution_vehicule === "Partagée") {
        console.log("🔄 Mode Partagé détecté...");

        const sharedTask = await Task.findOne({
          lieu: lieu, // Nefs mdina
          vehicule: { $ne: null }, // 3ndha tomobil
          // Overlap Date
          date_debut: { $lte: date_fin },
          date_fin: { $gte: date_debut },
        });

        if (sharedTask) {
          selectedVehicleId = sharedTask.vehicule; // Khoud nefs tomobil
          console.log("✅ Véhicule partagé trouvé !");
        }
      }

      // SCÉNARIO B : NOUVEAU VÉHICULE (Ila malqina walou partagé)
      if (!selectedVehicleId) {
        console.log("🔍 Recherche nouveau véhicule...");
        const freeVehicle = await Vehicle.findOne({
          ville: lieu,
          disponible: true,
          etat: "Bon",
        });

        if (freeVehicle) {
          selectedVehicleId = freeVehicle._id;
          // IMPORTANT: Bloquer l-vehicule bach may-t3tach l chi wahed akhor
          await Vehicle.findByIdAndUpdate(freeVehicle._id, {
            disponible: false,
          });
          console.log("✅ Nouveau véhicule assigné.");
        } else {
          console.log("⚠️ Aucun véhicule disponible.");
        }
      }
    }
    // =========================================================

    const fichier_joint = req.file ? req.file.path : null;

    const task = await Task.create({
      titre,
      description,
      type,
      date_debut,
      date_fin,
      heure_debut: heure_debut || "09:00",
      heure_fin: heure_fin || "17:00",
      lieu,
      nature,
      specialites,
      grade_requis,
      remuneree: remuneree === "true",
      vehicule_necessaire: isVehiculeReq,
      attribution_vehicule, // "Individuelle" ou "Partagée"
      vehicule: selectedVehicleId,
      nombre_places,
      fichier_joint,
      status: "En Attente",
      assignedTo: [],
      createdBy: req.user._id,
    });

    await logAction(
      req.user._id,
      "Création Tâche",
      `Tâche: ${titre}`,
      `Type: ${type}`,
    );

    const fullTask = await Task.findById(task._id)
      .populate("assignedTo")
      .populate("vehicule");

    // Sockets & Emails (Kif ma kanu)
    const io = req.app.get("io");
    if (io) {
      io.emit("task_created", fullTask);
      io.emit("history_updated");
    }

    const staffMembers = await User.find({
      role: { $in: ["SuperAdmin", "Coordinateur", "Auditeur"] },
      _id: { $ne: req.user._id },
    });

    for (const staff of staffMembers) {
      const notifMsg = `🆕 Nouvelle mission crée : "${titre}"`;
      const savedNotif = await Notification.create({
        recipient: staff._id,
        message: notifMsg,
        type: "Info",
      });

      try {
        await sendEmail({
          email: staff.email,
          subject: "🆕 Alerte : Nouvelle mission créée",
          html: getNewTaskAlertTemplate(staff.nom, titre, req.user.nom),
        });
      } catch (e) {
        console.error("Mail error", e);
      }

      if (io) io.to(staff._id.toString()).emit("new_notification", savedNotif);
    }

    console.log(`✅ Tâche créée avec succès.`);
    res.status(201).json(fullTask);
  } catch (error) {
    console.error("❌ Erreur Création:", error);
    res.status(400).json({ message: error.message });
  }
};
// 2. RETIRER AUDITEUR (Fix: Mise à jour sans doublon)
const removeAuditorFromTask = async (req, res) => {
  try {
    const { taskId, userId } = req.body;

    const auditeur = await User.findById(userId);
    const auditeurName = auditeur ? auditeur.nom : "Utilisateur Inconnu";

    // 1. Jib Tâche
    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ message: "Introuvable" });

    // 2. Retirer de l'équipe active
    task.assignedTo = task.assignedTo.filter((id) => id.toString() !== userId);

    // 3. 🔥 FIX HNA: Modifier la réponse existante au lieu d'en ajouter une
    const existingResponseIndex = task.responses.findIndex(
      (r) => r.user.toString() === userId,
    );

    if (existingResponseIndex !== -1) {
      // ILA KAN DEJA JAWB (Accepté/En Attente...), BDDEL LIH STATUT
      task.responses[existingResponseIndex].status = "Retiré";
      task.responses[existingResponseIndex].motif =
        "Retiré par l'administrateur";
      task.responses[existingResponseIndex].date = new Date(); // Update date
    } else {
      // ILA MA KANCH (Cas rare), ZID WE7DA JDIDA
      task.responses.push({
        user: userId,
        status: "Retiré",
        motif: "Retiré par l'administrateur",
        date: new Date(),
      });
    }

    // 4. Si équipe vide -> En Attente
    if (task.assignedTo.length === 0) {
      task.status = "En Attente";
    }

    await task.save();

    try {
      const fullTask = await Task.findById(taskId)
        .populate("assignedTo")
        .populate("vehicule")
        .populate({ path: "responses.user", select: "nom email" });

      const io = req.app.get("io");
      if (io) {
        io.emit("task_updated", fullTask); // باش الصفحة ترفريشا
        io.emit("history_updated"); // باش التاريخ يبان
      }
    } catch (socketErr) {
      console.error("⚠️ Socket Error:", socketErr.message);
    }

    // 7. Log History (هنا فين كان المشكل غالباً)
    try {
      await logAction(
        req.user._id,
        "RETIRÉ DE LA TÂCHE",
        `Tâche: ${task.titre}`,
        `Auditeur: ${auditeurName}`, // استعملنا المتغير اللي جبناه الفوق
      );
    } catch (logErr) {
      console.error("⚠️ History Log Error:", logErr.message);
      // ما كانديروش return error، كنكملو عادي
    }

    // ✅ نجاح (200 OK) - دابا الـ Frontend غيفهم بلي كلشي داز مزيان
    res.json({ message: "Auditeur retiré avec succès" });
  } catch (error) {
    console.error("❌ CRASH FINAL:", error);
    // هادي غتوقع غير إلا task.save() فشلات (مثلا model enum غالط)
    res.status(500).json({ message: error.message });
  }
};

// 3. RÉPONSE / DÉLÉGATION (LOGIQUE FINALISÉE)
const respondToTask = async (req, res) => {
  try {
    const {
      response,
      motif,
      delegateToId,
      lieu,
      date_debut,
      heure_debut,
      justificatif,
    } = req.body;
    const task = await Task.findById(req.params.id);
    const userId = req.user._id.toString();

    if (!task) return res.status(404).json({ message: "Introuvable" });

    // =========================================================
    // CAS 1 : DÉLÉGATION (On ajoute, on force Affecté, et ON SORT)
    // =========================================================
    if (response === "Délégué") {
      const newAuditor = await User.findOne({
        _id: delegateToId,
        isActive: true,
      });
      if (!newAuditor)
        return res.status(400).json({ message: "Auditeur cible invalide" });

      // Ajouter le nouveau sans doublon
      if (!task.assignedTo.includes(delegateToId)) {
        task.assignedTo.push(delegateToId);
      }

      task.delegatedFrom = userId;
      task.status = "Affecté"; // Force le bleu
      task.date_affectation = new Date(); // Reset Timer

      console.log(
        `🔄 [Log] Délégation par ${req.user.nom} -> Statut forcé à AFFECTÉ`,
      );

      await task.save();

      // Notifications
      await Notification.create({
        recipient: delegateToId,
        message: `Délégation: ${task.titre}`,
        type: "Info",
      });
      const io = req.app.get("io");
      io.to(delegateToId.toString()).emit("new_notification", {
        message: `Mission déléguée: ${task.titre}`,
      });

      const formattedDate = new Date(task.date_debut).toLocaleDateString(
        "fr-FR",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        },
      );
      const formattedTime = task.heure_debut
        ? task.heure_debut.replace("/", ":")
        : "00:00";

      // On utilise motif ou justificatif (selon ce que le front envoie)
      const finalJustif =
        justificatif || motif || "Délégation de mission pour collaboration.";

      try {
        await sendEmail({
          email: newAuditor.email,
          subject: `🔄 Délégation de mission : ${task.titre}`,
          html: getAssignmentTemplate(
            newAuditor.nom,
            task.titre,
            task.lieu,
            formattedDate,
            formattedTime,
            // ⚠️ On passe bien la justification ici
            finalJustif,
            true, // isDelegation = true
          ),
        });
        console.log("✅ Email de délégation envoyé !");
      } catch (mailErr) {
        // Zid had log bach t3ref ila kan mouchkil f Gmail
        console.error("❌ Erreur envoi email délégation:", mailErr.message);
      }

      // Emit Global Update
      const updatedTask = await Task.findById(task._id)
        .populate("assignedTo")
        .populate("vehicule")
        .populate({ path: "responses.user", select: "nom email" });

      io.emit("task_updated", updatedTask);

      // 🛑 STOP ! On sort ici pour ne pas faire le calcul global en bas
      return res.json(updatedTask);
    }

    // =========================================================
    // CAS 2 : ACCEPTER / REFUSER / TERMINER (Recalcul Global)
    // =========================================================

    // 1. Enregistrer la réponse dans l'historique
    const existingIndex = task.responses.findIndex(
      (r) => r.user.toString() === userId,
    );
    if (existingIndex > -1) {
      task.responses[existingIndex].status = response;
      task.responses[existingIndex].motif = response === "Refusé" ? motif : "";
      task.responses[existingIndex].date = new Date();
    } else {
      task.responses.push({
        user: userId,
        status: response,
        motif: response === "Refusé" ? motif : "",
        date: new Date(),
      });
    }

    // 2. 🔥 LOGIQUE SPÉCIALE REFUSÉ : On retire l'utilisateur de l'équipe active
    if (response === "Refusé") {
      task.assignedTo = task.assignedTo.filter(
        (id) => id.toString() !== userId,
      );
    }

    // 3. --- RECALCUL DU STATUT GLOBAL ---

    if (response === "Terminé") {
      task.status = "Terminé";
      if (task.vehicule)
        await Vehicle.findByIdAndUpdate(task.vehicule, { disponible: true });
    } else {
      // On regarde qui RESTE dans l'équipe
      const currentTeamIds = task.assignedTo.map((id) => id.toString());

      // Si l'équipe est devenue VIDE (tout le monde a refusé)
      if (currentTeamIds.length === 0) {
        task.status = "Refusé"; // Ou "En Attente" si tu préfères
        if (task.vehicule)
          await Vehicle.findByIdAndUpdate(task.vehicule, { disponible: true });
      } else {
        // S'il reste des gens, on regarde ce qu'ils ont dit
        const teamResponses = task.responses.filter((r) =>
          currentTeamIds.includes(r.user.toString()),
        );

        // Est-ce que quelqu'un a accepté ? (Consensus : 1 OUI suffit)
        const someoneAccepted = teamResponses.some(
          (r) => r.status === "Accepté",
        );

        if (someoneAccepted) {
          task.status = "Accepté"; // Vert
        } else {
          task.status = "Affecté"; // Bleu (En attente de réponse des autres)
        }
      }
    }

    await task.save();
    await logAction(
      userId,
      `Réponse Mission: ${response}`,
      `Tâche: ${task.titre}`,
      `Statut: ${task.status}`,
    );

    // 🔥 --- NOUVEAU : NOTIFIER LES ADMINS --- 🔥
    const io = req.app.get("io");

    // 1. Jib ga3 les Admins w les Coordinateurs
    const admins = await User.find({
      role: { $in: ["SuperAdmin", "Coordinateur"] },
    });

    // 2. Sifet notif l kola wa7ed fihom
    for (const admin of admins) {
      const adminNotif = await Notification.create({
        recipient: admin._id,
        message: `L'auditeur ${req.user.nom} a ${response} la mission : ${task.titre}`,
        type: "Info",
      });
      // Sifet via Socket direct l hadak l-admin
      if (io) io.to(admin._id.toString()).emit("new_notification", adminNotif);
    }

    const updatedTask = await Task.findById(task._id)
      .populate("assignedTo")
      .populate("vehicule")
      .populate({ path: "responses.user", select: "nom email" });
    if (io) {
      io.emit("task_updated", updatedTask); // <--- HADI KAT-TRIGGER LES STATS
      io.emit("history_updated"); // <--- HADI KAT-TRIGGER LA LISTE LOGS
    }

    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// 4. GET BY ID (Fix Refresh Inconnu)
const getTaskById = async (req, res) => {
  try {
    const task = await populateTask(req.params.id); // Utilise le helper complet
    if (task) res.json(task);
    else res.status(404).json({ message: "Non trouvé" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// 5. GET ALL TASKS (FILTRE DATE COMPLET)
const getTasks = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 6;
    const skip = (page - 1) * limit;

    const { year, dateFrom, dateTo } = req.query;

    console.log(
      `🔎 [Filtres reçus] From: ${dateFrom}, To: ${dateTo}, Year: ${year}`,
    );

    let query = {};

    /* ===========================
       FILTRE DATE GLOBAL
       =========================== */
    if (dateFrom && dateTo) {
      const start = new Date(`${dateFrom}T00:00:00.000Z`);
      const end = new Date(`${dateTo}T23:59:59.999Z`);

      query.$or = [
        // 1. Créées dans la période
        { createdAt: { $gte: start, $lte: end } },

        // 2. Début dans la période
        { date_debut: { $gte: start, $lte: end } },

        // 3. Fin dans la période
        { date_fin: { $gte: start, $lte: end } },

        // 4. Tâches qui chevauchent toute la période
        {
          date_debut: { $lte: start },
          date_fin: { $gte: end },
        },
      ];

      console.log(
        `   👉 Intervalle DB: ${start.toISOString()} -> ${end.toISOString()}`,
      );
    } else if (year) {
      /* ===========================
       FILTRE ANNÉE (fallback)
       =========================== */
      const startDate = new Date(`${year}-01-01T00:00:00.000Z`);
      const endDate = new Date(`${year}-12-31T23:59:59.999Z`);

      query.$or = [
        { createdAt: { $gte: startDate, $lte: endDate } },
        { date_debut: { $gte: startDate, $lte: endDate } },
        { date_fin: { $gte: startDate, $lte: endDate } },
      ];
    }

    const [total, tasks] = await Promise.all([
      Task.countDocuments(query),
      Task.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("assignedTo", "nom email role")
        .populate("vehicule"),
    ]);

    console.log(`   ✅ Tâches trouvées: ${tasks.length}`);

    res.json({
      tasks,
      page,
      pages: Math.max(Math.ceil(total / limit), 1),
      totalTasks: total,
    });
  } catch (error) {
    console.error("❌ Erreur getTasks:", error);
    res.status(500).json({ message: error.message });
  }
};

// 4. MISE À JOUR (CORRIGÉE & ROBUSTE)
const updateTask = async (req, res) => {
  try {
    console.log("📝 Update Request ID:", req.params.id);
    console.log("📦 Body reçu:", req.body); // <-- Chouf hna wach remuneree kiban

    // 1. Copie propre
    const cleanBody = { ...req.body };

    // 2. Nettoyage des vides
    Object.keys(cleanBody).forEach((key) => {
      if (cleanBody[key] === "" || cleanBody[key] === "null") {
        cleanBody[key] = undefined;
      }
    });

    // 3. Spécialités (String -> Array)
    if (typeof cleanBody.specialites === "string") {
      cleanBody.specialites = cleanBody.specialites
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s !== "");
    }

    // 4. 🔥 FIX BOOLEANS (Hadi hiya l-mohimma) 🔥
    // Haka kan-ضمنo anna "false", false, "true", true kulhom i-duzo
    if (cleanBody.remuneree !== undefined) {
      cleanBody.remuneree = String(cleanBody.remuneree) === "true";
    }

    if (cleanBody.vehicule_necessaire !== undefined) {
      cleanBody.vehicule_necessaire =
        String(cleanBody.vehicule_necessaire) === "true";
    }

    // 5. 🔥 LOGIQUE VÉHICULE (Nettoyage) 🔥
    // Ila bddelti "Véhicule Nécessaire" rdditiha NON, khassna n-tl9o tomobil
    if (cleanBody.vehicule_necessaire === false) {
      const currentTask = await Task.findById(req.params.id);
      if (currentTask && currentTask.vehicule) {
        // N-libéréw tomobil l-qdima
        await Vehicle.findByIdAndUpdate(currentTask.vehicule, {
          disponible: true,
        });
        // N-ms7oha mn l-task
        cleanBody.vehicule = null;
      }
    }

    // 6. Update
    const task = await Task.findByIdAndUpdate(req.params.id, cleanBody, {
      new: true,
      runValidators: true,
    });

    if (!task) return res.status(404).json({ message: "Tâche introuvable" });

    // 7. Log History
    await logAction(
      req.user._id,
      "MISE À JOUR TÂCHE",
      `Tâche: ${task.titre}`,
      `Rémunérée: ${task.remuneree ? "Oui" : "Non"}`,
    );

    // 8. Populate & Emit
    const fullTask = await Task.findById(task._id)
      .populate("assignedTo")
      .populate("vehicule")
      .populate({ path: "responses.user", select: "nom email" });

    const io = req.app.get("io");
    if (io) {
      io.emit("task_updated", fullTask);
      io.emit("history_updated");
    }

    console.log("✅ Tâche mise à jour:", fullTask.remuneree);
    res.json(fullTask);
  } catch (error) {
    console.error("❌ Erreur Update:", error);
    res.status(500).json({ message: error.message });
  }
};
// 4. SUPPRESSION (AVEC NOTIFICATION SOCKET)
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Vérif ID
    if (!id.match(/^[0-9a-fA-F]{24}$/))
      return res.status(400).json({ message: "ID Invalide" });

    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ message: "Tâche introuvable" });

    // 2. Libérer véhicule
    if (task.vehicule) {
      await Vehicle.findByIdAndUpdate(task.vehicule, { disponible: true });
      req.app.get("io").emit("vehicle_updated");
    }

    // 3. Sauvegarder titre avant suppression (pour la notif)
    const taskTitle = task.titre;

    // 4. Supprimer
    await Task.deleteOne({ _id: id });

    // 🔥 LOG HISTORY : SUPPRESSION
    await logAction(
      req.user._id,
      "SUPPRESSION TÂCHE",
      `Tâche: ${taskTitle}`,
      `Supprimé par Admin`,
    );

    // 5. 🔥 SOCKET EMIT (ID + TITRE) 🔥
    // كنصيفطو أوبجي باش الفرونت يعرف شنو تمسح
    const io = req.app.get("io");
    io.emit("task_deleted", {
      id: id,
      titre: taskTitle,
      actionBy: req.user._id, // <--- شكون مسح؟ (Admin ID)
    });
    io.emit("history_updated");

    res.json({ message: "Mission supprimée avec succès" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  respondToTask,
  updateTask,
  deleteTask,
  removeAuditorFromTask,
};
