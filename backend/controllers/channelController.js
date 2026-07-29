const Channel = require("../models/Channel");

// 1. GET CHANNELS (AUTO-INIT)
const getChannels = async (req, res) => {
  console.log("🏁 [Controller] getChannels demarré...");
  try {
    const user = req.user;
    let filter = {};

    // Ila Admin -> Kichouf Kolchi
    if (user.role === "SuperAdmin" || user.role === "Coordinateur") {
      filter = {};
    }
    // Ila Auditeur -> Kichouf Public + Li dyalo (Specialité wla ID)
    else {
      filter = {
        $or: [
          { type: "public" },
          { isDefault: true },
          { allowedSpecialites: { $in: [user.specialite] } },
          { allowedUsers: { $in: [user._id] } },
        ],
      };
    }
    // نجيبو القنوات مرتبة: Default هما اللولين، عاد الجديد
    let channels = await Channel.find(filter).sort({
      isDefault: -1,
      createdAt: 1,
    });

    // 🔥 FIX: إلا كانت الداتابيز خاوية، نكريو القنوات الافتراضية دابا
    if (channels.length === 0) {
      console.log("📭 Aucune chaîne trouvée. Création des défauts...");

      const defaults = [
        {
          name: "Général",
          description: "Discussions globales",
          isDefault: true,
        },
        {
          name: "Annonces",
          description: "Informations importantes",
          isDefault: true,
        },
        {
          name: "Support IT",
          description: "Problèmes techniques",
          isDefault: true,
        },
        { name: "Détente", description: "Pause café ☕", isDefault: true },
      ];

      // نزيدوهم
      await Channel.insertMany(defaults);

      // نعاودو نجبدوهم باش نصيفطوهم
      channels = await Channel.find().sort({ isDefault: -1, createdAt: 1 });
    }

    res.json(channels);
  } catch (error) {
    console.error("Erreur getChannels:", error);
    res.status(500).json({ message: error.message });
  }
};

// 2. CREATE
const createChannel = async (req, res) => {
  try {
    // 🔥 Kunt nassi hado f l-code l-9dim
    const { name, description, type, allowedSpecialites, allowedUsers } =
      req.body;

    const exists = await Channel.findOne({
      name: { $regex: new RegExp(`^${name}$`, "i") },
    });
    if (exists)
      return res.status(400).json({ message: "Ce canal existe déjà." });

    const channel = await Channel.create({
      name,
      description,
      isDefault: false,
      createdBy: req.user._id,
      // 🔥 Daba ghadi it-sjlou
      type: type || "public",
      allowedSpecialites: allowedSpecialites || [],
      allowedUsers: allowedUsers || [],
    });

    const io = req.app.get("io");
    io.emit("channels_updated");

    res.status(201).json(channel);
  } catch (error) {
    res.status(400).json({ message: "Erreur création." });
  }
};

// 3. DELETE
const deleteChannel = async (req, res) => {
  try {
    const channel = await Channel.findById(req.params.id);
    if (!channel) return res.status(404).json({ message: "Introuvable" });

    if (channel.isDefault) {
      return res
        .status(403)
        .json({ message: "Interdit de supprimer un canal système." });
    }

    // 🔥 SOCKET EMIT
    const io = req.app.get("io");
    io.emit("channels_updated");

    await channel.deleteOne();
    res.json({ message: "Supprimé" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateChannel = async (req, res) => {
  try {
    // 🔥 Jib permissions mn req.body
    const { name, description, type, allowedSpecialites, allowedUsers } =
      req.body;

    const channel = await Channel.findById(req.params.id);

    if (!channel) return res.status(404).json({ message: "Salon introuvable" });
    if (channel.isDefault)
      return res.status(403).json({ message: "Interdit." });

    // Update fields
    if (name) channel.name = name;
    if (description) channel.description = description;

    // 🔥 Update permissions (MOUHIM)
    if (type) channel.type = type;
    // Hna kan-rddou l-array dima wakha ykon khawi
    channel.allowedSpecialites = allowedSpecialites || [];
    channel.allowedUsers = allowedUsers || [];

    await channel.save();

    const io = req.app.get("io");
    if (io) io.emit("channels_updated");

    res.json(channel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getChannels, createChannel, deleteChannel, updateChannel };
