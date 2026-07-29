import api from "./api";

const getVehicles = async (page = 1) => {
  const res = await api.get(`/vehicles?page=${page}&limit=100`);
  return res.data;
};

const addVehicle = async (data) => {
  const res = await api.post("/vehicles", data);
  return res.data;
};

const updateVehicle = async (id, data) => {
  const res = await api.put(`/vehicles/${id}`, data);
  return res.data;
};

const deleteVehicle = async (id) => {
  const res = await api.delete(`/vehicles/${id}`);
  return res.data;
};

export default { getVehicles, addVehicle, updateVehicle, deleteVehicle };
