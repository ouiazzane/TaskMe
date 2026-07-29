import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials: true,
});

// 🔥 INTERCEPTOR SÉCURITÉ INTELIGENT 🔥
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 1. Ila l-mochkil f l-Login, khlli l-page dyal login t-t3aml
    if (error.config && error.config.url.includes("/auth/login")) {
      return Promise.reject(error);
    }

    // 2. Handling 401 (Token expired aw Session salat)
    if (error.response && error.response.status === 401) {
      if (
        window.location.pathname !== "/login" &&
        !window.location.pathname.includes("/reset-password")
      ) {
        // <--- ZID HADI
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }

    // 3. Handling 403 (Maintenance aw Désactivé aw Forbidden)
    if (error.response && error.response.status === 403) {
      const msg = error.response.data.message || "";

      if (msg.includes("désactivé") || msg.includes("maintenance")) {
        sessionStorage.setItem("login_alert", msg);
        localStorage.removeItem("user");
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
