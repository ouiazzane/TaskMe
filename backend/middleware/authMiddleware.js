const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Settings = require("../models/Settings");

const protect = async (req, res, next) => {
  let token;

  // 1. N9llbu 3la Token f COOKIES (Machi Header)
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // (Optionnel) Nkhlliw support l Header incas ou (bhal Postman)
  else if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  // 2. Ila malqinach token la hna la hna
  if (!token) {
    return res
      .status(401)
      .json({ message: "Non autorisé, aucun token trouvé" });
  }

  try {
    // 3. Décrypter le token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Jib l-User mn Database
    req.user = await User.findById(decoded.id).select("-password");

    if (!req.user) {
      return res.status(401).json({ message: "Utilisateur introuvable" });
    }

    // 🔥 5. SÉCURITÉ MAXIMALE : Check Status Actif 🔥
    // Hada howa l-feran (Le frein). Ila Admin dar Désactiver,
    // ay request ghadi t-7bess hna b erreur 403.
    if (req.user.isActive === false) {
      // N-ms7u Cookie bach n-t2kkdu annah déconnecté
      res.clearCookie("token");

      return res.status(403).json({
        message: "Compte désactivé. Contactez l'administrateur.",
      });
    }

    // CHECK MAINTENANCE
    if (req.user.role === "Auditeur") {
      const settings = await Settings.findOne();
      if (settings && settings.maintenance_mode) {
        res.clearCookie("token");
        return res.status(503).json({ message: "Système en maintenance." });
      }
    }

    next(); // Duz l-controller
  } catch (error) {
    console.error(error);
    res.status(401).json({ message: "Non autorisé, token invalide" });
  }
};

module.exports = { protect };
