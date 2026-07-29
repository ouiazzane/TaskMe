const cron = require("node-cron");
const Task = require("../models/Task");
const Notification = require("../models/Notification");
const Vehicle = require("../models/Vehicle");
const User = require("../models/User");
const { getAutoStatusTemplate } = require("./emailTemplates");
const sendEmail = require("../utils/sendEmail"); // ✅ IMPORT EMAIL

const startCronJobs = (io) => {
  // TEST: S'exécute toutes les 10 secondes
  cron.schedule(
    "* * * * *",
    async () => {
      const now = new Date();
      // ⚠️ TEST: 1 Minute en arrière (Au lieu de 24h)
      // Pour la prod, remplacer par: Date.now() - 24 * 60 * 60 * 1000
      const deadline = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      console.log(
        `\n⏰ [CRON ${now.toLocaleTimeString()}] Recherche tâches avant : ${deadline.toLocaleTimeString()}`
      );

      try {
        // 1. Chercher TOUTES les tâches 'Affecté'
        const tasksToCheck = await Task.find({
          status: "Affecté",
          date_affectation: { $lte: deadline },
        });

        console.log(
          `   👉 Tâches trouvées (Délai dépassé) : ${tasksToCheck.length}`
        );

        for (let task of tasksToCheck) {
          let hasChanged = false;

          // IDs de ceux qui ont déjà répondu
          const respondersIds = task.responses.map((r) => r.user.toString());

          // IDs de ceux qui DOIVENT répondre
          const currentTeamIds = task.assignedTo.map((uid) => uid.toString());

          // Filtrer ceux qui n'ont pas répondu
          const pendingUsers = currentTeamIds.filter((uid) => {
            const lastResp = task.responses
              .slice()
              .reverse()
              .find((r) => r.user.toString() === uid);

            // Si la dernière réponse est Accepté ou Terminé, on ne touche pas
            if (
              lastResp &&
              (lastResp.status === "Accepté" || lastResp.status === "Terminé")
            )
              return false;

            return true; // Il est en attente
          });

          if (pendingUsers.length === 0) {
            continue;
          }

          console.log(
            `   ⚡ Tâche "${task.titre}" : ${pendingUsers.length} auditeurs sans réponse.`
          );

          // Est-ce une délégation ?
          const isDelegation = task.delegatedFrom != null;

          // --- TRAITEMENT DES RETARDATAIRES ---
          for (const uid of pendingUsers) {
            hasChanged = true;

            // Récupérer l'utilisateur pour avoir son email
            const targetUser = await User.findById(uid);
            if (!targetUser) continue;

            if (isDelegation) {
              // ===================================================
              // CAS 1 : DÉLÉGATION -> AUTO REFUS + EMAIL
              // ===================================================
              console.log(`      ⛔ Auto-Refus pour User ${uid}`);

              task.responses.push({
                user: uid,
                status: "Refusé",
                motif: "⏰ Délai de réponse dépassé (Auto).",
                date: new Date(),
              });

              // 🔥 ZID HADI : Retirer de l'équipe active (Kima f Controller)
              task.assignedTo = task.assignedTo.filter(
                (id) => id.toString() !== uid
              );

              // 🔥 LOG HISTORY (AUTO REFUS)
              await logAction(
                uid, // On loggue au nom de l'auditeur pour qu'il le voie dans SON historique
                "RÉPONSE AUTO: REFUSÉ",
                `Tâche: ${task.titre}`,
                "Délai de délégation dépassé"
              );

              // Notification Web & Socket
              const msg = `Temps écoulé: Vous avez été retiré de "${task.titre}"`;
              await Notification.create({
                recipient: uid,
                message: msg,
                type: "Warning",
              });
              if (io)
                io.to(uid.toString()).emit("new_notification", {
                  message: msg,
                });

              // 🔥 EMAIL : ALERT REFUS
              try {
                const frontendUrl =
                  process.env.FRONTEND_URL || "http://localhost:5173";
                await sendEmail({
                  email: targetUser.email,
                  subject: `⏰ Délai dépassé : ${task.titre}`,
                  html: getAutoStatusTemplate(
                    targetUser.nom,
                    task.titre,
                    "Refusé",
                    frontendUrl,
                    true
                  ), // ✅ HTML Pro
                });
                console.log(
                  `      📧 Email refus envoyé à ${targetUser.email}`
                );
              } catch (e) {
                console.error("Erreur Email:", e.message);
              }
            } else {
              // ===================================================
              // CAS 2 : INITIAL -> AUTO ACCEPT + EMAIL
              // ===================================================
              console.log(`      ✅ Auto-Accept pour User ${uid}`);

              task.responses.push({
                user: uid,
                status: "Accepté",
                motif: "⏰ Acceptation automatique (24h).",
                date: new Date(),
              });

              // 🔥 LOG HISTORY (AUTO ACCEPT)
              await logAction(
                uid, // Au nom de l'auditeur
                "RÉPONSE AUTO: ACCEPTÉ",
                `Tâche: ${task.titre}`,
                "Validation automatique (24h)"
              );

              // Notification Web & Socket
              const msg = `Délai 24h: Tâche "${task.titre}" acceptée.`;
              await Notification.create({
                recipient: uid,
                message: msg,
                type: "Info",
              });
              if (io)
                io.to(uid.toString()).emit("new_notification", {
                  message: msg,
                });

              // 🔥 EMAIL : CONFIRMATION ACCEPTATION
              try {
                const frontendUrl =
                  process.env.FRONTEND_URL || "http://localhost:5173";
                await sendEmail({
                  email: targetUser.email,
                  subject: `✅ Acceptation automatique : ${task.titre}`,
                  html: getAutoStatusTemplate(
                    targetUser.nom,
                    task.titre,
                    "Accepté",
                    frontendUrl,
                    false
                  ), // ✅ HTML Pro
                });
                console.log(
                  `      📧 Email accept envoyé à ${targetUser.email}`
                );
              } catch (e) {
                console.error("Erreur Email:", e.message);
              }
            }
          }

          // --- RECALCUL DU STATUT GLOBAL ---
          if (hasChanged) {
            const allResponses = task.responses;
            const activeResponses = allResponses.filter((r) =>
              currentTeamIds.includes(r.user.toString())
            );

            const anyAccepted = activeResponses.some(
              (r) => r.status === "Accepté" || r.status === "Terminé"
            );

            if (anyAccepted) {
              task.status = "Accepté";
              console.log(`      🏁 Statut Global -> ACCEPTÉ`);
            } else {
              const allRefused = currentTeamIds.every((uid) => {
                const r = [...allResponses]
                  .reverse()
                  .find((res) => res.user.toString() === uid);
                return r && r.status === "Refusé";
              });

              if (allRefused) {
                task.status = "Refusé";
                console.log(`      🏁 Statut Global -> REFUSÉ`);
                if (task.vehicule)
                  await Vehicle.findByIdAndUpdate(task.vehicule, {
                    disponible: true,
                  });
              }
            }

            await task.save();

            const io = req.app.get("io"); // Ma t-nsach t-dwzu f les arguments dyal startCronJobs

            // NOTIFIER LES ADMINS DU CHANGEMENT AUTO
            const admins = await User.find({
              role: { $in: ["SuperAdmin", "Coordinateur"] },
            });
            const autoMsg = `[SYSTÈME] La tâche "${task.titre}" a été mise à jour automatiquement (Délai dépassé).`;

            for (const admin of admins) {
              const n = await Notification.create({
                recipient: admin._id,
                message: autoMsg,
                type: "Info",
              });
              if (io) io.to(admin._id.toString()).emit("new_notification", n);
            }

            // Socket Update
            const fullTask = await Task.findById(task._id)
              .populate("assignedTo")
              .populate("vehicule")
              .populate({ path: "responses.user", select: "nom email" });

            if (io) io.emit("task_updated", fullTask);
          }
        }
      } catch (error) {
        console.error("❌ Erreur Cron:", error);
      }
    },
    {
      scheduled: true,
      timezone: "Africa/Casablanca",
    }
  );
};

module.exports = startCronJobs;
