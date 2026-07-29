// ✅ L-IMPORT S7I7 (Naqta we7da hit huma f nafs dossier)
import api from "./api";

const getDashboardStats = async (year) => {
  try {
    const query = year ? `?year=${year}` : "";

    const res = await api.get(`/stats${query}`);
    return res.data;
  } catch (error) {
    console.error("Erreur API Stats:", error);
    throw error;
  }
};

export default { getDashboardStats };
