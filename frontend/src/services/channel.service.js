import api from "./api";

const getChannels = async () => {
  // ⚠️ T2akked anna '/chat' kaina qbel '/channels'
  const res = await api.get("/chat/channels");
  return res.data;
};

const createChannel = async (data) => {
  const res = await api.post("/chat/channels", data);
  return res.data;
};

const updateChannel = async (id, data) => {
    const res = await api.put(`/chat/channels/${id}`, data);
    return res.data;
};

const deleteChannel = async (id) => {
  const res = await api.delete(`/chat/channels/${id}`);
  return res.data;
};

export default { getChannels, createChannel, deleteChannel, updateChannel };
