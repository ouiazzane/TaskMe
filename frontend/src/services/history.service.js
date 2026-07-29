import api from "./api";

const getGlobalHistory = async (year, dateFrom = "", dateTo = "") => {
  const query = `?year=${year}&dateFrom=${dateFrom}&dateTo=${dateTo}`;
  const res = await api.get(`/history${query}`);
  return res.data;
};

const getMyHistory = async (year, dateFrom = "", dateTo = "") => {
  // 1. N-sawbou objet smitou params
  const params = {};

  // 2. N-3mrouh GHIR ila kant l-qima kayna (n-eviter dakchi l-khawi)
  if (year) {
    params.year = year;
  }

  // Hna l-truc: Ila dateFrom khawya, ma-ghadich t-dkhel f params, donc ma-ghadich tmchi f l-URL
  if (dateFrom) {
    params.dateFrom = dateFrom;
  }

  if (dateTo) {
    params.dateTo = dateTo;
  }
  const res = await api.get(`/history/my`, { params });
  return res.data;
};

const deleteLog = async (id) => {
  await api.delete(`/history/${id}`);
};

const clearHistory = async () => {
  await api.delete("/history");
};

export default { getGlobalHistory, getMyHistory, deleteLog, clearHistory };
