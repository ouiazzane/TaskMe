import { useState, useContext, useEffect } from "react";
import {
  Save,
  User,
  Mail,
  Award,
  BookOpen,
  Lock,
  ShieldCheck,
} from "lucide-react";
import AuthContext from "../../context/AuthContext";
import profileService from "../../services/profile.service";
import toast from "react-hot-toast";
// eslint-disable-next-line
import { motion } from "framer-motion";

const Profile = () => {
  const { user, updateUserLocal } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    nom: "",
    email: "",
    password: "",
  });

  // Remplir les données au chargement
  useEffect(() => {
    if (user) {
      setFormData({
        nom: user.nom || "",
        email: user.email || "",
        specialite: user.specialite || "",
        diplomes: user.diplomes ? user.diplomes.join(", ") : "",
        password: "",
      });
    }
  }, [user]);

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
      updateUserLocal(updatedUser);
      toast.success("Votre profil a été mis à jour avec succès !");
    } catch {
      toast.error("Erreur lors de la mise à jour");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Header Page */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-indigo-200">
          {user?.nom?.charAt(0)}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Mon Profil</h1>
          <p className="text-slate-500">
            Gérez vos informations personnelles et professionnelles.
          </p>
        </div>
      </div>

      {/* Carte Formulaire */}
      <div className="glass-panel p-8 rounded-3xl border border-white/60 shadow-xl">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Section 1: Informations de Base */}
          <div>
            <h3 className="text-lg font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <User size={20} className="text-indigo-500" /> Informations
              Personnelles
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                  Nom Complet
                </label>
                <div className="relative">
                  <User
                    className="absolute left-4 top-3.5 text-slate-400"
                    size={18}
                  />
                  <input
                    name="nom"
                    value={formData.nom}
                    onChange={handleChange}
                    className="input-hot !pl-12"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="absolute left-4 top-3.5 text-slate-400"
                    size={18}
                  />
                  <input
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="input-hot !pl-12"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Sécurité */}
          <div>
            <h3 className="text-lg font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <Lock size={20} className="text-amber-500" /> Sécurité
            </h3>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                Nouveau mot de passe
              </label>
              <div className="relative">
                <Lock
                  className="absolute left-4 top-3.5 text-slate-400"
                  size={18}
                />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="input-hot !pl-12"
                  placeholder="Laisser vide pour ne pas changer"
                />
              </div>
            </div>
          </div>

          {/* Bouton Save */}
          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-auto px-10 py-3 text-lg shadow-xl shadow-indigo-200"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  Enregistrement...
                </span>
              ) : (
                <>
                  <Save size={20} />
                  Mettre à jour mon profil
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;
