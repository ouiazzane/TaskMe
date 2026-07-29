const jwt = require("jsonwebtoken");

// Fonction pour générer un JSON Web Token (JWT)
const generateToken = (id, role) => {
  // On crypte l'ID de l'user et son Role dans le token
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: "30d", // Le token expire dans 30 jours
  });
};

module.exports = generateToken;
