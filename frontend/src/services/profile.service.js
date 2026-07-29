import api from "./api";

const updateMyProfile = async (data) => {
  const res = await api.put("/profile", data);
  return res.data; // Retourne le user mis à jour
};

export default { updateMyProfile };
