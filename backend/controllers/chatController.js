const Message = require("../models/Message");
const Channel = require("../models/Channel");
const Task = require("../models/Task");
const User = require("../models/User");

// ========================================================
// 🔥 HELPER: LOGIQUE DE NOTIFICATION UNIFIÉE 🔥
// ========================================================
const sendNotificationLogic = async (
  io,
  sender,
  content,
  taskId,
  channelId,
) => {
  const senderId = sender._id.toString();
  console.log(
    `📣 [NOTIF] Sender: ${sender.nom} | Task: ${taskId} | Channel: ${channelId}`,
  );

  // ------------------------------------
  // CAS 1 : TÂCHE (Discussion Mission)
  // ------------------------------------
  if (taskId && taskId !== "null") {
    try {
      const task = await Task.findById(taskId);

      if (!task) {
        console.log("❌ Tâche introuvable pour notif");
        return;
      }

      // 1. نجمعو كاع الناس المعنيين (Admins + Auditeurs Assignés)
      let recipients = [];

      // أ. نزيدو Auditeurs اللي ف التاش
      if (task.assignedTo && task.assignedTo.length > 0) {
        task.assignedTo.forEach((id) => recipients.push(id.toString()));
      }

      // ب. نزيدو Admins و Coordinateurs (حيت هما اللي كيجيريو)
      const admins = await User.find({
        role: { $in: ["SuperAdmin", "Coordinateur"] },
      });
      admins.forEach((admin) => recipients.push(admin._id.toString()));

      // 2. تصفية (Filter): نحيدو التكرار ونحيدو اللي صيفط الميساج (أنا)
      const uniqueRecipients = [...new Set(recipients)].filter(
        (id) => id !== senderId,
      );

      console.log(
        `🎯 [CIBLE] Envoi notif Tâche à ${uniqueRecipients.length} personnes :`,
        uniqueRecipients,
      );

      // 3. الإرسال (Envoi)
      uniqueRecipients.forEach((targetId) => {
        // نصيفطو لكل واحد ف "البيت" (Room) ديالو الخاص
        io.to(targetId).emit("chat_notification", {
          senderName: sender.nom,
          senderId: senderId,
          content: content,
          taskTitle: `Mission: ${task.titre}`,
          taskId: taskId, // باش فاش يكليكي يمشي للتاش
        });
      });
    } catch (e) {
      console.error("❌ Erreur Notif Tâche:", e);
    }
  }

  // ------------------------------------
  // CAS 2 : SALON (Public)
  // ------------------------------------
  else {
    let channelName = "#Général";
    const targetChannelId = channelId || taskId; // Des fois taskId contient channelId si null
    let targetUsers = [];

    // 1. N3rfou chmen Channel hada
    if (
      targetChannelId &&
      targetChannelId !== "general" &&
      targetChannelId !== "null"
    ) {
      try {
        const ch = await Channel.findById(targetChannelId);
        if (ch) {
          channelName = `#${ch.name}`;

          // 2. Logic de ciblage (Chkon ghadi ywslou notif)
          if (ch.type === "private") {
            // Jib ghir nass li 3ndhom specialité awla m-ajoutyin manuel
            targetUsers = await User.find({
              $or: [
                { role: { $in: ["SuperAdmin", "Coordinateur"] } }, // Admins dima
                { specialite: { $in: ch.allowedSpecialites } }, // Specialité match
                { _id: { $in: ch.allowedUsers } }, // ID match
              ],
              isActive: true,
              _id: { $ne: sender._id }, // Ma tsiftch l rassi
            }).select("_id");
          } else {
            // Public -> Kolchi
            targetUsers = await User.find({
              _id: { $ne: sender._id },
              isActive: true,
            }).select("_id");
          }
        }
      } catch (e) {
        console.log("Erreur notif channel", e);
      }
    } else {
      // Cas General (Default)
      targetUsers = await User.find({
        _id: { $ne: sender._id },
        isActive: true,
      }).select("_id");
    }

    // 3. Envoi
    targetUsers.forEach((u) => {
      io.to(u._id.toString()).emit("chat_notification", {
        senderName: sender.nom,
        senderId: senderId,
        content: content,
        taskTitle: channelName,
        taskId: null, // null kay3ni channel
        channelId: targetChannelId, // Zidna hada bach l-click yddik l channel
      });
    });
  }
};

// ========================================================
// 1. Envoyer TEXTE
// ========================================================
const sendMessage = async (req, res) => {
  try {
    const { content, taskId, channel } = req.body;

    // 🔥 FIX 1: Dima n-qelbou 3la l-ID l-7aqiqi
    let targetRoom = null;

    if (taskId && taskId !== "null") {
      targetRoom = taskId; // Tâche ID
    } else {
      // Cas Channel
      if (!channel || channel === "general") {
        // Jib ID dyal Général mn la base
        const genChannel = await Channel.findOne({ name: "Général" });
        targetRoom = genChannel ? genChannel._id.toString() : "general";
      } else {
        targetRoom = channel; // Channel ID déjà s7i7
      }
    }

    const newMessage = await Message.create({
      sender: req.user._id,
      content,
      task: taskId && taskId !== "null" ? taskId : null,
      channel: taskId ? null : targetRoom, // Sjel l-ID
      type: "text",
      readBy: [],
    });

    const fullMessage = await newMessage.populate("sender", "nom role");

    // 🔥 FIX 2: Emit l nefs l-ID
    const io = req.app.get("io");
    console.log(`📡 Envoi Socket vers Room: ${targetRoom}`);
    io.to(targetRoom).emit("receive_message", fullMessage);

    sendNotificationLogic(io, req.user, content, taskId, targetRoom);

    res.status(201).json(fullMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ========================================================
// 2. Envoyer FICHIER
// ========================================================
const uploadFile = async (req, res) => {
  try {
    const { taskId, channel, type } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ message: "Aucun fichier" });

    let msgType = type || "file";
    if (file.mimetype.startsWith("image/")) msgType = "image";
    else if (file.mimetype.startsWith("audio/")) msgType = "audio";

    const isTask = taskId && taskId.match(/^[0-9a-fA-F]{24}$/);

    const newMessage = await Message.create({
      sender: req.user._id,
      content: file.originalname,
      task: isTask ? taskId : null,
      channel: isTask ? null : channel || "general",
      type: msgType,
      fileUrl: file.path,
      readBy: [],
    });

    const fullMessage = await newMessage.populate("sender", "nom role");

    const io = req.app.get("io");
    const room = isTask ? taskId : channel || "general";
    io.to(room).emit("receive_message", fullMessage);

    // 🔥 Appel Notification
    const notifContent =
      msgType === "audio"
        ? "🎤 Message vocal"
        : `📎 Fichier: ${file.originalname}`;
    sendNotificationLogic(
      io,
      req.user,
      notifContent,
      isTask ? taskId : null,
      channel,
    );

    res.status(201).json(fullMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ... (Garde getMessages, markMessagesRead, deleteMessage comme avant) ...
const getMessages = async (req, res) => {
  try {
    const { contextId } = req.params;
    let query = {};

    // Check si c'est un ID MongoDB (24 chars)
    if (contextId.match(/^[0-9a-fA-F]{24}$/)) {
      // 🔥 HNA L-FIX: Qelleb f 'task' AW 'channel' bnafss l-ID
      query = {
        $or: [{ task: contextId }, { channel: contextId }],
      };
    } else {
      // Pour le cas 'general' (string)
      query = { task: null, channel: contextId };
    }

    const messages = await Message.find(query)
      .populate("sender", "nom role email")
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const markMessagesRead = async (req, res) => {
  try {
    const { contextId } = req.body;
    const userId = req.user._id;
    const query =
      contextId && contextId.match(/^[0-9a-fA-F]{24}$/)
        ? { task: contextId }
        : { task: null, channel: contextId || "general" };
    await Message.updateMany(
      { ...query, sender: { $ne: userId }, readBy: { $ne: userId } },
      { $addToSet: { readBy: userId } },
    );
    const io = req.app.get("io");
    const room = contextId || "general";
    io.to(room).emit("messages_read_update", {
      readByUserId: userId,
      room: room,
    });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

const deleteMessage = async (req, res) => {
  try {
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ message: "Non trouvé" });

    // 🔥 FIX 3: N-3rfou Room fin kan l-message bach n-sifto delete event
    const room = msg.task ? msg.task.toString() : msg.channel.toString();

    await msg.deleteOne();

    // Sifet signal "message_deleted" l dik Room
    const io = req.app.get("io");
    console.log(`🗑️ Signal Suppression vers Room: ${room}`);
    io.to(room).emit("message_deleted", req.params.id);

    res.json({ message: "Supprimé" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
module.exports = {
  sendMessage,
  uploadFile,
  getMessages,
  markMessagesRead,
  deleteMessage,
};
