import { useState } from "react";
import {
  X,
  Save,
  User,
  Mail,
  Shield,
  Award,
  BookOpen,
  Edit3,
  Phone
} from "lucide-react";
// eslint-disable-next-line
import { motion, AnimatePresence } from "framer-motion";
import { GRADES, SPECIALITES, ROLE } from "../../utils/constants";

const UserForm = ({ userToEdit, onClose, onSubmit, loading }) => {
  // ✅ CORRECTION 1: Calculer "isCustom" DÈS LE DÉBUT (Pas de useEffect)
  const [isCustomSpec, setIsCustomSpec] = useState(() => {
    if (userToEdit?.specialite) {
      // Si la spécialité n'est PAS dans la liste, alors c'est "Autre" (Custom)
      return !SPECIALITES.includes(userToEdit.specialite);
    }
    return false;
  });

  // ✅ CORRECTION 2: Initialiser formData directement
  const [formData, setFormData] = useState({
    nom: userToEdit?.nom || "",
    email: userToEdit?.email || "",
    // Si tu as ajouté 'tel' dans ton formulaire, ajoute-le ici
    tel: userToEdit?.tel || "",
    role: userToEdit?.role || "Auditeur",
    grade: userToEdit?.grade || "",
    specialite: userToEdit?.specialite || "",
    diplomes: userToEdit?.diplomes ? userToEdit.diplomes.join(", ") : "",
  });

  // (Plus besoin de useEffect ici pour userToEdit)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handler spécial pour le Select
  const handleSelectChange = (e) => {
    const value = e.target.value;

    if (value === "Autre") {
      setIsCustomSpec(true);
      setFormData({ ...formData, specialite: "" }); // Vider pour laisser écrire
    } else {
      setIsCustomSpec(false);
      setFormData({ ...formData, specialite: value });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      // Si grade est vide, on envoie null (pour que Mongoose accepte)
      grade: formData.grade === "" ? null : formData.grade,
      // Si specialite est vide, on envoie null
      specialite: formData.specialite === "" ? null : formData.specialite,

      diplomes: formData.diplomes
        .split(",")
        .map((d) => d.trim())
        .filter((d) => d !== ""),
    };

    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-white/50"
      >
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
          <h2 className="text-xl font-bold text-slate-800">
            {userToEdit ? "Modifier le profil" : "Créer un utilisateur"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-red-50 hover:text-red-500 rounded-full transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {/* Ligne 1: Nom & Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                Nom Complet
              </label>
              <div className="relative">
                <User
                  className="absolute left-4 top-3.5 text-indigo-400"
                  size={18}
                />
                <input
                  name="nom"
                  value={formData.nom}
                  onChange={handleChange}
                  placeholder="EX: AHMED ALAMI"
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
                  className="absolute left-4 top-3.5 text-indigo-400"
                  size={18}
                />
                <input
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="exemple@gmail.com"
                  className="input-hot !pl-12"
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">
              Téléphone
            </label>
            <div className="relative">
              <Phone
                className="absolute left-4 top-3.5 text-indigo-400"
                size={18}
              />
              <input
                name="tel"
                value={formData.tel}
                onChange={handleChange}
                className="input-hot !pl-12"
                placeholder="06..."
              />
            </div>
          </div>

          {/* Ligne 2: Rôle & Grade */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                Rôle
              </label>
              <div className="relative">
                <Shield
                  className="absolute left-4 top-3.5 text-purple-400"
                  size={18}
                />
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="input-hot !pl-12 appearance-none cursor-pointer"
                >
                  <option value="">-- Sélectionner un rôle --</option>
                  {ROLE.map((role, idx) => (
                    <option key={idx} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                Grade
              </label>
              <div className="relative">
                <Award
                  className="absolute left-4 top-3.5 text-yellow-500"
                  size={18}
                />
                <select
                  name="grade"
                  value={formData.grade}
                  onChange={handleChange}
                  className="input-hot !pl-12 appearance-none cursor-pointer"
                >
                  <option value="">-- Sélectionner une grade --</option>
                  {GRADES.map((grade, index) => (
                    <option key={index} value={grade}>
                      Grade {grade}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Ligne 3: SPÉCIALITÉ (SELECT + INPUT AUTRE) */}
          <div className="space-y-3 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
            <div className="space-y-1">
              <label className="text-xs font-bold text-indigo-800 uppercase ml-1">
                Spécialité
              </label>
              <div className="relative">
                <Award
                  className="absolute left-4 top-3.5 text-blue-400"
                  size={18}
                />

                {/* LE SELECT */}
                <select
                  // Si c'est custom, on force la valeur 'Autre' dans le select pour l'affichage
                  value={isCustomSpec ? "Autre" : formData.specialite}
                  onChange={handleSelectChange}
                  className="input-hot !pl-12 appearance-none cursor-pointer bg-white"
                >
                  <option value="">-- Choisir une spécialité --</option>
                  {SPECIALITES.map((spec, idx) => (
                    <option key={idx} value={spec}>
                      {spec}
                    </option>
                  ))}
                  <option value="Autre" className="font-bold text-indigo-600">
                    + Autre (Préciser)
                  </option>
                </select>
              </div>
            </div>

            {/* L'INPUT "AUTRE" (S'affiche seulement si Autre est choisi) */}
            <AnimatePresence>
              {isCustomSpec && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="relative mt-2">
                    <Edit3
                      className="absolute left-4 top-3.5 text-indigo-500"
                      size={18}
                    />
                    <input
                      name="specialite"
                      value={formData.specialite}
                      onChange={handleChange}
                      className="input-hot !pl-12 border-indigo-300 focus:ring-indigo-200"
                      placeholder="Écrivez la nouvelle spécialité ici..."
                      autoFocus
                      required
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Ligne 4: Diplômes */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">
              Diplômes
            </label>
            <div className="relative">
              <BookOpen
                className="absolute left-4 top-4 text-green-500"
                size={18}
              />
              <textarea
                name="diplomes"
                value={formData.diplomes}
                onChange={handleChange}
                className="input-hot !pl-12 min-h-[80px] py-3"
                placeholder="Séparez par des virgules..."
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-auto px-8"
            >
              {loading ? (
                "Sauvegarde..."
              ) : (
                <>
                  <Save size={18} /> Enregistrer
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default UserForm;
