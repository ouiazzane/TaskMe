// backend/controllers/profileController.js
const User = require("../models/User");
const bcrypt = require("bcryptjs");

// @desc    Mettre à jour mon profil
// @route   PUT /api/profile
const updateProfile = async (req, res) => {
  try {
    // 🔍 Debug: Chuf chno jay mn Frontend f Terminal
    console.log("📦 Data reçue du Frontend:", req.body);

    const user = await User.findById(req.user._id);
    if (!user)
      return res.status(404).json({ message: "Utilisateur non trouvé" });

    // Mise à jour simple (Nettoyage des données)
    user.nom = req.body.nom || user.nom;
    user.email = req.body.email || user.email;
    user.tel = req.body.tel !== undefined ? req.body.tel : user.tel;

    // Pour les auditeurs
    if (user.role === "Auditeur") {
      user.specialite = req.body.specialite || user.specialite;
      user.diplomes = req.body.diplomes || user.diplomes;
    }

    // Changement de mot de passe si envoyé
    if (req.body.password && req.body.password.trim() !== "") {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.password, salt);
      console.log("🔑 Mot de passe mis à jour");
    }

    const updatedUser = await user.save();
    console.log("✅ Profil sauvegardé avec succès");

    res.json(updatedUser);
  } catch (error) {
    // 🚨 Hna ghadi n-fshou l-mouchkil
    console.error("❌ ERREUR BACKEND PROFILE:", error.message);
    res.status(500).json({ message: "Erreur serveur : " + error.message });
  }
};

// User kychouf Profil dyalo
const getMyProfile = async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json(user);
};

// User kybddel Mot de passe dyalo (Volontaire)
const updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id);

  if (user && (await bcrypt.compare(currentPassword, user.password))) {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();
    res.json({ message: "Mot de passe mis à jour" });
  } else {
    res.status(400).json({ message: "Ancien mot de passe incorrect" });
  }
};

module.exports = { getMyProfile, updateProfile, updatePassword };
