const User = require("../models/User");
const bcrypt = require("bcryptjs");
const {
  getRoleChangeTemplate,
  getAuditorWelcomeTemplate,
} = require("../utils/emailTemplates");
const sendEmail = require("../utils/sendEmail");
const Notification = require("../models/Notification");
const { logAction } = require("./historyController");

// @desc    Créer un nouvel utilisateur (Admin seulement)
// @route   POST /api/users
// @access  Private (Admin) - Walakin ghnsta3mloha public mera whda bach ncreew SuperAdmin
// @desc    Créer un utilisateur + Envoyer Email
const createUser = async (req, res) => {
  try {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const { nom, email, tel, role, grade, specialite, diplomes } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists)
      return res.status(400).json({ message: "Email déjà utilisé" });

    // 1. Générer mot de passe temporaire
    const tempPassword = Math.random().toString(36).slice(-8) + "!Aa1";

    // 2. Hasher le mot de passe
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(tempPassword, salt);

    // 3. Créer l'utilisateur
    const user = await User.create({
      nom,
      email,
      tel,
      role,
      grade,
      specialite,
      diplomes,
      password: hashedPassword,
      mustChangePassword: true,
    });

    // 🔥 ENVOI DE L'EMAIL HAUT GAMME 🔥
    try {
      await sendEmail({
        email: user.email,
        subject: `🚀 Bienvenue dans l'équipe TaskMe - ${nom}`,
        message: `Identifiants: ${email} / ${tempPassword}`, // Fallback
        html: getAuditorWelcomeTemplate(
          nom,
          email,
          tempPassword,
          role,
          frontendUrl,
        ), // Template Pro
      });
      console.log(`📧 Email de bienvenue envoyé à l'auditeur: ${email}`);
    } catch (emailError) {
      console.error("⚠️ Email Error:", emailError.message);
    }

    await logAction(
      req.user._id,
      "CRÉATION UTILISATEUR",
      `Utilisateur: ${user.nom}`,
      `Rôle: ${user.role}`,
    );

    res.status(201).json({
      _id: user._id,
      nom,
      email,
      role,
      tel,
      message: "Utilisateur créé et email envoyé.",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Changer le rôle d'un utilisateur (SuperAdmin seulement)
// @route   PUT /api/users/:id/role
const updateUserRole = async (req, res) => {
  try {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const { role } = req.body;
    const user = await User.findById(req.params.id);

    if (!user)
      return res.status(404).json({ message: "Utilisateur introuvable" });

    const oldRole = user.role;
    user.role = role;
    const updatedUser = await user.save();

    // 🔥 1. SOCKET UPDATE (Mise à jour immédiate du tableau)
    const io = req.app.get("io");
    if (io) io.emit("user_updated", updatedUser);

    // 🔥 2. EMAIL DE NOTIFICATION (Au concerné)
    if (oldRole !== role) {
      try {
        await sendEmail({
          email: user.email,
          subject: "🔄 Mise à jour de votre rôle - TaskMe",
          html: getRoleChangeTemplate(user.nom, oldRole, role, frontendUrl), // ✅ HTML Pro
        });
      } catch (e) {
        console.error("Email role error:", e.message);
      }

      // 🔥 3. WEB NOTIFICATION (Au concerné)
      const msg = `Votre rôle a été changé en : ${role}`;
      await Notification.create({
        recipient: user._id,
        message: msg,
        type: "Info",
      });
      if (io)
        io.to(user._id.toString()).emit("new_notification", { message: msg });
    }

    await logAction(
      req.user._id,
      "CHANGEMENT DE RÔLE",
      `Cible: ${user.nom}`,
      `De [${oldRole}] vers [${role}]`,
    );

    res.json({
      message: "Rôle mis à jour et utilisateur notifié",
      user: updatedUser,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Récupérer TOUS les utilisateurs (HADI LI KANT NAQSAK)
// @route   GET /api/users
const getAllUsers = async (req, res) => {
  try {
    // On récupère tout sauf le mot de passe
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Modifier un utilisateur (SuperAdmin)
// @route   PUT /api/users/:id
const updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      // On met à jour les champs si ils sont envoyés, sinon on garde l'ancien
      user.nom = req.body.nom || user.nom;
      user.email = req.body.email || user.email;
      user.tel = req.body.tel || user.tel;

      // SuperAdmin peut tout changer (Grade, Spécialité, Diplômes)
      user.grade = req.body.grade || user.grade;
      user.specialite = req.body.specialite || user.specialite;
      user.diplomes = req.body.diplomes || user.diplomes;
      user.isActive =
        req.body.isActive !== undefined ? req.body.isActive : user.isActive;

      // 🔥 LOGIC DÉSACTIVATION TEMPS RÉEL 🔥
      // Ila l-Admin bddel isActive rddha FALSE
      if (req.body.isActive === false && user.isActive === true) {
        const io = req.app.get("io");
        // Sifet signal l l-User b dabet
        io.to(user._id.toString()).emit(
          "force_logout",
          "Votre compte a été désactivé par l'administrateur.",
        );
      }

      user.isActive =
        req.body.isActive !== undefined ? req.body.isActive : user.isActive;

      const updatedUser = await user.save();

      // 🔥 AJOUT: SIGNAL GLOBAL (HADI HIYA LI KHASSAK)
      // N-3lmu ga3 les Admins anna had l-user tbeddel (Status, Nom, etc.)
      const io = req.app.get("io");
      io.emit("user_updated", updatedUser);

      await logAction(
        req.user._id,
        "MISE À JOUR PROFIL",
        `Cible: ${user.nom}`,
        "Modification des informations",
      );

      res.json(updatedUser);
    } else {
      res.status(404).json({ message: "Utilisateur introuvable" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Supprimer un utilisateur (SuperAdmin)
// @route   DELETE /api/users/:id
// SUPPRIMER UN UTILISATEUR
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      // SÉCURITÉ : Empêcher de supprimer soi-même
      if (user._id.toString() === req.user._id.toString()) {
        return res
          .status(400)
          .json({ message: "Impossible de se supprimer soi-même" });
      }

      const io = req.app.get("io");

      // 1. 🔥 KICK (JRI 3LIH) : Sifet signal l l-User bach y-logouti
      if (io) {
        io.to(user._id.toString()).emit(
          "force_logout",
          "Votre compte a été supprimé définitivement par l'administrateur.",
        );
      }

      // 2. SUPPRESSION
      await user.deleteOne();

      // 3. 🔥 UPDATE LISTE : 3lem ga3 les Admins bach y-7iyduh mn Tableau
      if (io) {
        io.emit("user_deleted", user._id); // Sifet ghir ID
      }

      await logAction(
        req.user._id,
        "SUPPRESSION UTILISATEUR",
        `Cible: ${userName}`,
        "Compte supprimé définitivement",
      );

      res.json({ message: "Utilisateur supprimé avec succès" });
    } else {
      res.status(404).json({ message: "Utilisateur introuvable" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createUser,
  getAllUsers,
  updateUserRole,
  updateUser,
  deleteUser,
};
