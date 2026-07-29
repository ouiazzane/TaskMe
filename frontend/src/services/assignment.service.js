import api from "./api";

// 1. Manuel
const assignManually = async (data) => {
  console.log("🚀 [Front Service] Envoi assignManually:", data); // <--- LOG
  const res = await api.post('/assignments/manual', data);
  return res.data;
};

// 2. Semi-Auto (Suggestion)
const getSemiAutoSuggestion = async (taskId) => {
  const res = await api.get(`/assignments/semi-auto/${taskId}`);
  return res.data; // { mode, candidat, rapport }
};

// 3. IA (Analyse)
const runAutoIA = async (taskId) => {
  const res = await api.post("/assignments/auto-ia", { taskId });
  return res.data; // { mode, candidat, rapport }
};

// 4. Validation Finale (Pour Semi & IA)
const validateAssignment = async (data) => {
  //data = { taskId, userId, mode, rapport, justificatif_coordinateur }
  console.log("🚀 [Front Service] Envoi validateAssignment:", data); // <--- LOG
  const res = await api.post("/assignments/validate", data);
  return res.data;
};

export default {
  assignManually,
  getSemiAutoSuggestion,
  runAutoIA,
  validateAssignment,
};
