import { createContext, useState, useEffect } from "react";
import api from "../services/api";
import toast from "react-hot-toast";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Vérification de session au chargement
  useEffect(() => {
    const checkUser = async () => {
      try {
        // On tente de récupérer le profil via le Cookie HttpOnly
        const { data } = await api.get("/profile");
        setUser(data);
      } catch {
        // Si 401 ou 404, on considère qu'il n'est pas connecté
        // Pas besoin de log d'erreur ici, c'est normal si on est pas connecté
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkUser();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post("/auth/login", { email, password });
      setUser(res.data.user); // Mise à jour immédiate
      toast.success(`Bonjour ${res.data.user.nom}`);
      return {
        success: true,
        requirePasswordChange: res.data.requirePasswordChange,
      };
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
      return { success: false };
    }
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
      setUser(null);
      window.location.href = "/login";
    } catch (err) {
      console.error(err);
    }
  };

  const updateUserLocal = (newUserData) => {
    setUser(newUserData);
  };

  return (
    <AuthContext.Provider
      value={{ user, login, logout, loading, updateUserLocal }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
