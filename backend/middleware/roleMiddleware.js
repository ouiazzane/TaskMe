// Vérifier le rôle de l'utilisateur
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Accès interdit : Le rôle ${req.user.role} n'est pas autorisé.`,
      });
    }
    next();
  };
};
module.exports = { authorize };
