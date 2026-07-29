import api from "./api";

const getMyNotifications = async () => {
  const res = await api.get("/notifications");
  return res.data;
};

const markAsRead = async (id) => {
  const res = await api.put(`/notifications/${id}/read`);
  return res.data;
};

export default { getMyNotifications, markAsRead };
