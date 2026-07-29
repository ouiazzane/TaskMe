import api from "./api";

// 1. Get All
const getTasks = async (year, page = 1, dateFrom = "", dateTo = "") => {
  // On ajoute les dates à l'URL
  const query = `?year=${year}&page=${page}&limit=6&dateFrom=${dateFrom}&dateTo=${dateTo}`;
  const res = await api.get(`/tasks${query}`);
  return res.data;
};

// 2. Get One (HADI LI WA7LA)
const getTaskById = async (id) => {
  console.log("🚀 Service: Asking for Task ID:", id); // Log pour debugger
  const res = await api.get(`/tasks/${id}`);
  return res.data;
};

// 3. Create
const createTask = async (taskData) => {
  const res = await api.post("/tasks", taskData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

// 4. Update
const updateTask = async (id, data) => {
  const res = await api.put(`/tasks/${id}`, data);
  return res.data;
};

// 5. Delete
const deleteTask = async (id) => {
  const res = await api.delete(`/tasks/${id}`);
  return res.data;
};

// 6. Respond
const respondToTask = async (id, data) => {
  const res = await api.put(`/tasks/${id}/respond`, data);
  return res.data;
};

// ⚠️ L-IMPORT L-MOHIM JIDDAN
const taskService = {
  getTasks,
  getTaskById, // <--- WACH HADI KAYNA 3NDK?
  createTask,
  updateTask,
  deleteTask,
  respondToTask,
};

export default taskService;
