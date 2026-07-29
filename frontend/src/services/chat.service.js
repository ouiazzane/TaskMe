import api from "./api";

const getMessages = async (contextId) => {
  // contextId = ID du channel OU ID de la tâche
  const res = await api.get(`/chat/${contextId}`);
  return res.data;
};

const sendTextMessage = async (content, contextId) => {
  // Detection : Est-ce une tâche (ID Mongo) ou un Channel (String 'general' ou ID Mongo) ?
  // Pour simplifier : Le backend gère la distinction.
  // On envoie tout. Si c'est un channel, taskId sera null ou ignoré par le back si on envoie channelId.

  // Astuce : On regarde si c'est une tâche via l'URL (si on est dans /tasks/...)
  // MAIS ici on est dans le service.
  // On va supposer : Si contextId est "general" ou un ID de channel créé, c'est un channel.

  const payload = {
    content,
    type: "text",
    // On envoie les deux, le backend triera
    taskId: contextId,
    channel: contextId,
  };
  const res = await api.post("/chat/text", payload);
  return res.data;
};

const sendFileMessage = async (file, contextId) => {
  const formData = new FormData();
  formData.append("file", file);

  // Pour le fichier, on envoie le contextId dans les deux champs, le backend décidera
  formData.append("taskId", contextId);
  formData.append("channel", contextId);

  let type = "file";
  if (file.type.startsWith("image/")) type = "image";
  else if (file.type.startsWith("audio/")) type = "audio";
  formData.append("type", type);

  const res = await api.post("/chat/file", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

const deleteMessage = async (messageId) => {
  const res = await api.delete(`/chat/${messageId}`);
  return res.data;
};

export default { getMessages, sendTextMessage, sendFileMessage, deleteMessage };
