const Notification = require("../models/Notification");

// Jib notifs dyal l-user connecté
const getMyNotifications = async (req, res) => {
  try {
    const notifs = await Notification.find({ recipient: req.user._id }).sort({
      createdAt: -1,
    }); // Jdid lfo9
    res.json(notifs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Marquer comme lue
const markAsRead = async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getMyNotifications, markAsRead };
