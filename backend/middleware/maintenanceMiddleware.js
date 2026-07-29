const Settings = require("../models/Settings");

const checkMaintenance = async (req, res, next) => {
  try {
    // 1. نجيبو الإعدادات
    const settings = await Settings.findOne();

    // 2. واش Maintenance شاعلة؟ وشكون اللي باغي يدخل؟
    // كنسمحو غير لـ SuperAdmin و Coordinateur يدخلو وقت الصيانة
    if (settings && settings.maintenance_mode && req.user.role === "Auditeur") {
      return res.status(503).json({
        message:
          "⚠️ Le système est actuellement en maintenance. Veuillez réessayer plus tard.",
      });
    }

    next();
  } catch (error) {
    next();
  }
};

module.exports = { checkMaintenance };
