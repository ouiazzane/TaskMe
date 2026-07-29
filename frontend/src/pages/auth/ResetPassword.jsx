import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
// eslint-disable-next-line
import { motion } from "framer-motion";
import { Lock, Key, CheckCircle, Eye, EyeOff } from "lucide-react";
import api from "../../services/api";
import toast from "react-hot-toast";

const ResetPassword = () => {
  const { token } = useParams(); // <-- Hna kanjibu l-code mn URL
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. Validation Basique
    if (password !== confirmPassword) {
      return toast.error("Les mots de passe ne correspondent pas");
    }
    if (password.length < 6) {
      return toast.error("Le mot de passe doit avoir 6 caractères min.");
    }

    setLoading(true);

    try {
      // 2. Appel Backend
      // PUT /api/auth/reset-password/:token
      await api.put(`/auth/reset-password/${token}`, { password });

      toast.success("Mot de passe modifié avec succès !");

      // 3. Redirection automatique vers Login aprés 2 secondes
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Lien invalide ou expiré");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-50 p-4 relative overflow-hidden">
      {/* Decor */}
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md glass-panel p-8 rounded-3xl border border-white/60 shadow-2xl"
      >
        <div className="text-center mb-8">
          <div className="mx-auto w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mb-4 shadow-sm">
            <Key size={28} />
          </div>
          <h2 className="text-2xl font-bold">Nouveau mot de passe</h2>
          <p className="text-slate-500 text-sm mt-1">Sécurisez votre compte</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Nouveau Password */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-slate-400" />
            </div>
            <input
              type={showPassword ? "text" : "password"} // <--- Hna l-qaleb
              className="input-hot !pl-12 !pr-12 w-full" // Zid padding right bach mat-ghthch l-3in l-ktiba
              placeholder="Nouveau mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button" // Darori type="button" bach ma-y-dirch submit l-form
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-indigo-600 transition-colors"
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Confirm Password */}
          <div className="relative">
            <div className="absolute top-1/2 -translate-y-1/2 left-4 text-slate-400">
              <CheckCircle className="h-5 w-5" />
            </div>
            <input
              type={showConfirmPassword ? "text" : "password"} // <--- Hna l-qaleb
              className="input-hot !pl-12 !pr-12 w-full" // Zid padding right bach mat-ghthch l-3in l-ktiba
              placeholder="Confirmer le mot de passe"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <button
              type="button" // Darori type="button" bach ma-y-dirch submit l-form
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-indigo-600 transition-colors"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Mise à jour..." : "Réinitialiser le mot de passe"}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
