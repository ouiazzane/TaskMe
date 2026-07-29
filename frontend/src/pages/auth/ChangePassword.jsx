import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
// eslint-disable-next-line
import { motion } from "framer-motion";
import { Lock, CheckCircle, ShieldAlert, Eye, EyeOff } from "lucide-react";
import api from "../../services/api";
import toast from "react-hot-toast";
import AuthContext from "../../context/AuthContext";

const ChangePassword = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();

  // Bach n-misiw à jour l-user f Context mli y-sali
  const { updateUserLocal } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      return toast.error("Les mots de passe ne correspondent pas");
    }
    if (password.length < 6) {
      return toast.error("Le mot de passe doit faire 6 caractères min.");
    }

    setLoading(true);

    try {
      // Appel API : PUT /api/auth/change-initial-password
      const res = await api.put("/auth/change-initial-password", {
        newPassword: password,
      });

      toast.success("Compte activé avec succès !");

      // Update Context (Bach mustChangePassword ywlli false f l-memoire)
      if (updateUserLocal && res.data.user) {
        updateUserLocal(res.data.user);
      }

      // Redirection vers Dashboard
      setTimeout(() => {
        navigate("/dashboard");
      }, 1000);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Erreur lors du changement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-50 p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-br from-indigo-50/50 to-purple-50/50 pointer-events-none"></div>

      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md glass-panel p-8 rounded-3xl border border-white/60 shadow-2xl relative z-10"
      >
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 mb-4 shadow-sm animate-pulse">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-2xl font-bold">Activation Requise</h2>
          <p className="text-slate-500 text-sm mt-2 px-4">
            Pour sécuriser votre compte, veuillez changer votre mot de passe
            temporaire.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Nouveau Password */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">
              Nouveau mot de passe
            </label>
            <div className="relative">
              <div className="absolute top-1/2 -translate-y-1/2 left-4 text-slate-400">
                <Lock className="h-5 w-5" />
              </div>
              <input
                type={showPassword ? "text" : "password"} 
                className="input-hot !pl-12 w-full"
                placeholder="Minimum 6 caractères"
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
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">
              Confirmer
            </label>
            <div className="relative">
              <div className="absolute top-1/2 -translate-y-1/2 left-4 text-slate-400">
                <CheckCircle className="h-5 w-5" />
              </div>
              <input
                type={showConfirmPassword ? "text" : "password"} 
                className="input-hot !pl-12 w-full"
                placeholder="Répétez le mot de passe"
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
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Activation..." : "Activer mon compte"}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default ChangePassword;
