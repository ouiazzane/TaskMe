const User = require("../models/User");
const bcrypt = require("bcryptjs");
const sendEmail = require("./sendEmail");
const { getWelcomeTemplate } = require("./emailTemplates");
const { logAction } = require("../controllers/historyController"); // 🔥 Import Log

const createRootAdmin = async () => {
  try {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173"; 
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPass = process.env.ADMIN_PASSWORD;
    const adminTel = process.env.ADMIN_TEL || "0600000000"; 

    if (!adminEmail || !adminPass) return;

    const adminExists = await User.findOne({ email: adminEmail });

    if (!adminExists) {
      console.log("🚀 Initialisation du système...");

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(adminPass, salt);

      const rootAdmin = await User.create({
        nom: "Super Admin ",
        email: adminEmail,
        password: hashedPassword,
        tel: adminTel,
        role: "SuperAdmin",
        mustChangePassword: true,
      });

      // 1. 🔥 ENREGISTREMENT DANS L'HISTORIQUE (TRAÇABILITÉ)
      // On utilise l'ID du nouvel admin créé pour dire que c'est lui l'auteur de l'initialisation
      await logAction(
        rootAdmin._id,
        "INITIALISATION SYSTÈME",
        "Base de données",
        "Système initialisé par Root Seeder (Auto)"
      );

      // 2. 🔥 ENVOI DE L'EMAIL HAUT GAMME (HTML)
      try {
        await sendEmail({
          email: adminEmail,
          subject: "🚀 Bienvenue sur TaskMe - Initialisation du Système",
          message: `Identifiants: ${adminEmail} / ${adminPass}`, // Fallback
          html: getWelcomeTemplate(
            "Monsieur le Directeur",
            adminEmail,
            adminPass,
            frontendUrl
          ), // HTML Pro
        });
        console.log("📧 Email de bienvenue envoyé au patron.");
      } catch (mailErr) {
        console.error("⚠️ Erreur envoi mail seeder:", mailErr.message);
      }

      console.log("✅ Système prêt. Identifiants envoyés.");
    }
  } catch (error) {
    console.error("❌ Erreur Seeder:", error.message);
  }
};

module.exports = createRootAdmin;
