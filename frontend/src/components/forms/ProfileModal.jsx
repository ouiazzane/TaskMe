import { useState, useContext } from "react";
import {
  X,
  Save,
  User,
  Mail,
  Award,
  BookOpen,
  Lock,
  ShieldCheck,
  Phone,
  Sparkles,
} from "lucide-react";
import AuthContext from "../../context/AuthContext";
import profileService from "../../services/profile.service";
import toast from "react-hot-toast";
import { motion } from "framer-motion";

const ProfileModal = ({ onClose }) => {
  const { user, updateUserLocal } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    nom: user?.nom || "",
    email: user?.email || "",
    tel: user?.tel || "",
    specialite: user?.specialite || "",
    diplomes: user?.diplomes ? user.diplomes.join(", ") : "",
    password: "",
  });

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      ...formData,
      diplomes: formData.diplomes
        .split(",")
        .map((d) => d.trim())
        .filter((d) => d),
    };
    if (!payload.password) delete payload.password;

    try {
      const updatedUser = await profileService.updateMyProfile(payload);
      if (updateUserLocal) updateUserLocal(updatedUser);
      toast.success("Profil mis à jour !");
      onClose();
    } catch {
      toast.error("Erreur de mise à jour");
    } finally {
      setLoading(false);
    }
  };

  return (
    /* ⚠️ L-FIX DYAL L-POSITION: 
       Kan-forcer 'fixed left-0 top-0' w 'w-screen h-screen' bach n-kharjouh mn l-mouchkil d Sidebar 
    */
    <div className="fixed inset-0 left-0 top-0 w-screen h-screen z-[9999] flex items-center justify-center bg-slate-900/40 backdrop-blur-md transition-all duration-500">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 30 }}
        /* L-Modal Boite Solid - Design Luxe */
        className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[2.5rem] shadow-[0_30px_60px_-12px_rgba(0,0,0,0.5)] overflow-hidden border border-white/20 relative mx-4"
      >
        {/* Header Header */}
        <div className="p-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 flex justify-between items-center">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg">
              {user?.nom?.charAt(0)}
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-800 dark:text-white tracking-tight">
                Configuration du profil
              </h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                Identité & Sécurité
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-red-50 hover:text-red-500 rounded-full transition-all text-slate-400"
          >
            <X size={24} />
          </button>
        </div>

        {/* Formulaire Scrollable */}
        <div className="p-10 max-h-[75vh] overflow-y-auto custom-scrollbar">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* NOM */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] ml-2">
                  Nom Complet
                </label>
                <div className="relative group">
                  <User
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors"
                    size={20}
                  />
                  <input
                    name="nom"
                    value={formData.nom}
                    onChange={handleChange}
                    className="input-hot !pl-12 !py-4 w-full"
                    required
                  />
                </div>
              </div>

              {/* EMAIL */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] ml-2">
                  Adresse Email
                </label>
                <div className="relative group">
                  <Mail
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors"
                    size={20}
                  />
                  <input
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="input-hot !pl-12 !py-4 w-full"
                    required
                  />
                </div>
              </div>

              {/* TEL */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">
                  Numéro de Téléphone
                </label>
                <div className="relative group">
                  <Phone
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors"
                    size={20}
                  />
                  <input
                    name="tel"
                    value={formData.tel}
                    onChange={handleChange}
                    className="input-hot !pl-12 !py-4 w-full"
                    placeholder="06XXXXXXXX"
                  />
                </div>
              </div>

              {/* MOT DE PASSE */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">
                  Nouveau Mot de passe
                </label>
                <div className="relative group">
                  <Lock
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors"
                    size={20}
                  />
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="input-hot !pl-12 !py-4 w-full"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>

            {/* Section Pro (Auditeur seulement) */}
            {user?.role === "Auditeur" && (
              <div className="p-8 bg-slate-50/50 dark:bg-slate-800/40 rounded-[2rem] border border-slate-100 dark:border-slate-800 space-y-6">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-sm uppercase tracking-widest">
                  <Sparkles size={16} /> Expertise
                </div>
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">
                      Spécialité
                    </label>
                    <div className="relative">
                      <Award
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"
                        size={20}
                      />
                      <input
                        name="specialite"
                        value={formData.specialite}
                        onChange={handleChange}
                        className="input-hot !pl-12 bg-white dark:bg-slate-900"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">
                      Diplômes
                    </label>
                    <div className="relative">
                      <BookOpen
                        className="absolute left-4 top-5 text-slate-300"
                        size={20}
                      />
                      <textarea
                        name="diplomes"
                        value={formData.diplomes}
                        onChange={handleChange}
                        className="input-hot !pl-12 min-h-[100px] py-4 bg-white dark:bg-slate-900"
                        placeholder="Master, Certification..."
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex justify-end gap-4 pt-6 border-t border-slate-50 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-8 py-4 rounded-2xl text-slate-500 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-95"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-auto !px-12 !py-4 shadow-2xl shadow-indigo-500/40 font-black tracking-wide"
              >
                {loading ? "Traitement..." : "Enregistrer"}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default ProfileModal;
