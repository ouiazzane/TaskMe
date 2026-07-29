import api from "./api";

const getAllUsers = async () => {
  const res = await api.get("/users");
  return res.data;
};

const createUser = async (userData) => {
  const res = await api.post("/users", userData);
  return res.data;
};

const updateUser = async (id, userData) => {
  const res = await api.put(`/users/${id}`, userData);
  return res.data;
};

const updateUserRole = async (id, role) => {
  const res = await api.put(`/users/${id}/role`, { role });
  return res.data;
};

const deleteUser = async (id) => {
  const res = await api.delete(`/users/${id}`);
  return res.data;
};

// ⚠️ HADI HIYA LI KANT NAQSAK AWLA GHALTA
const userService = {
  getAllUsers,
  createUser,
  updateUser,
  updateUserRole,
  deleteUser,
};

export default userService;
