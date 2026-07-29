import api from "./api";

const authService = {
  // Connexion
  async login(credentials) {
    try {
      const response = await api.post("/auth/login", credentials);
      const { token, user, expiresIn, refreshToken } = response.data;

      // Stocker dans localStorage
      localStorage.setItem("token", token);
      localStorage.setItem("refreshToken", refreshToken);
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("tokenExpiry", Date.now() + expiresIn * 1000);

      return { token, user, expiresIn, refreshToken };
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
          "Erreur de connexion. Veuillez vérifier vos identifiants."
      );
    }
  },

  // Inscription
  async register(userData) {
    try {
      const response = await api.post("/auth/register", userData);
      const { token, user, expiresIn, refreshToken } = response.data;

      // Stocker dans localStorage
      localStorage.setItem("token", token);
      localStorage.setItem("refreshToken", refreshToken);
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("tokenExpiry", Date.now() + expiresIn * 1000);

      return { token, user, expiresIn, refreshToken };
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
          "Erreur lors de l'inscription. Veuillez réessayer."
      );
    }
  },

  // Déconnexion
  logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    localStorage.removeItem("tokenExpiry");
  },

  // Rafraîchir le token
  async refreshToken() {
    try {
      const refreshToken = localStorage.getItem("refreshToken");
      const response = await api.post("/auth/refresh", { refreshToken });
      const { token, expiresIn } = response.data;

      localStorage.setItem("token", token);
      localStorage.setItem("tokenExpiry", Date.now() + expiresIn * 1000);
      return token;
    } catch {
      this.logout();
      throw new Error("Session expirée. Veuillez vous reconnecter.");
    }
  },

  // Vérifier si l'utilisateur est connecté
  isAuthenticated() {
    const token = localStorage.getItem("token");
    const tokenExpiry = localStorage.getItem("tokenExpiry");

    if (!token || !tokenExpiry) {
      return false;
    }

    // Vérifier si le token a expiré
    if (Date.now() > parseInt(tokenExpiry)) {
      // Essayer de rafraîchir le token
      try {
        this.refreshToken();
        return true;
      } catch {
        this.logout();
        return false;
      }
    }

    return true;
  },

  // Obtenir l'utilisateur courant
  getCurrentUser() {
    const userStr = localStorage.getItem("user");
    if (!userStr) return null;

    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  // Obtenir le token
  getToken() {
    return localStorage.getItem("token");
  },

  // Mot de passe oublié
  async forgotPassword(email) {
    try {
      await api.post("/auth/forgot-password", { email });
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
          "Erreur lors de l'envoi du mail de réinitialisation."
      );
    }
  },

  // Réinitialiser le mot de passe
  async resetPassword(token, newPassword) {
    try {
      await api.post("/auth/reset-password", { token, newPassword });
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
          "Erreur lors de la réinitialisation du mot de passe."
      );
    }
  },

  // Vérifier l'email
  async verifyEmail(token) {
    try {
      await api.post("/auth/verify-email", { token });
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
          "Erreur lors de la vérification de l'email."
      );
    }
  },

  // Resend verification email
  async resendVerificationEmail(email) {
    try {
      await api.post("/auth/resend-verification", { email });
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
          "Erreur lors de l'envoi du mail de vérification."
      );
    }
  },
};

export default authService;
