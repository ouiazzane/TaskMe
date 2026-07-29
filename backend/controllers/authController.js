const User = require("../models/User");
const Settings = require("../models/Settings");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");
const crypto = require("crypto"); // Pour générer le token reset
const sendEmail = require("../utils/sendEmail");
const { getPasswordResetTemplate } = require("../utils/emailTemplates");

const isProduction = process.env.NODE_ENV === "production";

// Helper: Config des Cookies (Bach man3awduch nktboha kola mrra)
const cookieOptions = {
  httpOnly: true,
  secure: isProduction, // True f production
  sameSite: isProduction ? "none" : "lax", // Khass 'none' bach l-cookie y-dzo bin domains f prod
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

// @desc    Authentification utilisateur & Récupération du Token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (user && (await bcrypt.compare(password, user.password))) {
      if (!user.isActive) {
        return res.status(403).json({
          message: "Ce compte a été désactivé, Contacter l'administrateur.",
        });
      }

      // Ila kan Auditeur, w Maintenance شاعلة -> Blockih
      if (user.role === "Auditeur") {
        const settings = await Settings.findOne();
        if (settings && settings.maintenance_mode) {
          return res.status(503).json({
            message: "⚠️ Système en maintenance. Réssayer ultérierement.",
          });
        }
      }

      // Générer Token
      const token = generateToken(user._id, user.role);

      // Cas 1: Doit changer mot de passe (On envoie quand même le cookie temporaire)
      if (user.mustChangePassword) {
        return res
          .status(200)
          .cookie("token", token, {
            httpOnly: true,
            // Ila knna f production (Vercel), khass 'secure' tkoun true
            secure: true,
            // Ila knna f production, sameSite khass tkon 'none' (hit frontend o backend machi nefs domain)
            sameSite: "none",
            maxAge: 24 * 60 * 60 * 1000,
          }) // 10 min temp
          .json({
            requirePasswordChange: true,
            user: {
              _id: user._id,
              nom: user.nom,
              email: user.email,
              role: user.role,
            },
            // ⚠️ Pas de token dans le JSON ici !
          });
      }

      // Cas 2: Login Normal
      res
        .status(200)
        .cookie("token", token, cookieOptions) // <-- HNA L-QALB: Cookie automatiqué
        .json({
          requirePasswordChange: false,
          user: {
            _id: user._id,
            nom: user.nom,
            email: user.email,
            role: user.role,
            grade: user.grade,
            specialite: user.specialite,
            diplomes: user.diplomes,
          },
        });
    } else {
      res.status(401).json({ message: "Email ou mot de passe incorrect" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Changer password initial (Update Cookie)
// @route   PUT /api/auth/change-initial-password
const changeInitialPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    const userId = req.user._id;

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "6 caractères minimum." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { password: hashedPassword, mustChangePassword: false },
      { new: true }
    );

    // 🔥 AJOUT: SIGNAL SOCKET POUR L'ADMIN (TEMPS RÉEL) 🔥
    const io = req.app.get("io");
    if (io) {
      // Hada ghadi y-mchi l 'Users.jsx' dyal Admin w y-bddel l-loun
      io.emit("user_updated", updatedUser);
    }

    // Générer Nouveau Token Permanent
    const newToken = generateToken(updatedUser._id, updatedUser.role);

    // Mettre à jour le Cookie
    res
      .status(200)
      .cookie("token", newToken, cookieOptions) // <-- Mise à jour du cookie
      .json({
        message: "Mot de passe changé avec succès",
        user: {
          _id: updatedUser._id,
          nom: updatedUser.nom,
          email: updatedUser.email,
          role: updatedUser.role,
        },
      });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// @desc    Mot de passe oublié (Envoi Email)
// @route   POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res
        .status(404)
        .json({ message: "Aucun utilisateur avec cet email" });
    }

    // 1. Générer le token de réinitialisation
    const resetToken = crypto.randomBytes(20).toString("hex");

    // 2. Hasher le token et le sauvegarder dans la DB
    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");
    user.resetPasswordExpire = Date.now() + 60 * 60 * 1000; // Valide 10 minutes

    await user.save({ validateBeforeSave: false });

    // 3. Créer l'URL de réinitialisation (Lien Frontend)
    const resetUrl = `${frontendUrl}/reset-password/${resetToken}`;
    const message = getPasswordResetTemplate(user.nom, resetUrl);

    try {
      await sendEmail({
        email: user.email,
        subject: "TaskMe - Réinitialisation du mot de passe",
        message: message,
      });

      res.status(200).json({ success: true, message: "Email envoyé" });
    } catch (error) {
      // Si l'envoi échoue, on annule tout
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return res
        .status(500)
        .json({ message: "Erreur lors de l'envoi de l'email" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Réinitialiser le mot de passe (Via le lien email)
// @route   PUT /api/auth/reset-password/:resetToken
const resetPassword = async (req, res) => {
  try {
    // 1. Hasher le token reçu pour le comparer avec la DB
    const resetPasswordToken = crypto
      .createHash("sha256")
      .update(req.params.resetToken)
      .digest("hex");

    // 2. Chercher l'utilisateur avec ce token valide et non expiré
    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Lien invalide ou expiré" });
    }

    // 3. Mettre à jour le mot de passe
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(req.body.password, salt);

    // Nettoyer les champs reset
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    // Au cas où c'était son premier login, on considère qu'il a changé son pass
    user.mustChangePassword = false;

    await user.save();

    res
      .status(200)
      .json({ success: true, message: "Mot de passe mis à jour avec succès" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Logout (Khassna n-ms7u Cookie)
const logoutUser = (req, res) => {
  res.cookie("token", "", {
    httpOnly: true,
    expires: new Date(0), // Date passé = Suppression immediate
  });
  res.status(200).json({ success: true, message: "Déconnecté" });
};

module.exports = {
  loginUser,
  logoutUser,
  changeInitialPassword,
  forgotPassword,
  resetPassword,
};
