const Settings = require("../models/Settings");

// Get Settings
const getSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update Settings (LE CŒUR DU PROBLÈME)
const updateSettings = async (req, res) => {
  try {
    console.log("⚙️ [Backend] Reçu demande update settings:", req.body);

    const settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});

    const turningOn =
      req.body.maintenance_mode === true && settings.maintenance_mode === false;

    // Mise à jour
    settings.max_missions_simultanees =
      req.body.max_missions_simultanees || settings.max_missions_simultanees;
    settings.poids_specialite =
      req.body.poids_specialite || settings.poids_specialite;
    settings.poids_diplome = req.body.poids_diplome || settings.poids_diplome;
    settings.poids_historique =
      req.body.poids_historique || settings.poids_historique;

    // Update boolean (attention au false)
    if (req.body.maintenance_mode !== undefined) {
      settings.maintenance_mode = req.body.maintenance_mode;
    }

    await settings.save();
    console.log("✅ [Backend] Settings sauvegardés DB.");

    // 🔥 SOCKET EMIT 🔥
    if (turningOn) {
      console.log(
        "🚀 [Backend] Maintenance activée ! Envoi du signal Socket..."
      );
      const io = req.app.get("io");
      if (io) {
        io.emit("maintenance_started", "⚠️ Maintenance du système en cours...");
        console.log("📡 [Backend] Signal 'maintenance_started' envoyé à tous.");
      } else {
        console.error("❌ [Backend] Socket IO non trouvé !");
      }
    }

    res.json(settings);
  } catch (error) {
    console.error("Erreur Settings:", error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getSettings, updateSettings };
