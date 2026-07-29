import { useState, useEffect } from "react";
import {
  X,
  Save,
  FileText,
  Calendar,
  MapPin,
  Briefcase,
  Car,
  UploadCloud,
  DollarSign,
  Edit3,
} from "lucide-react";
import { format } from "date-fns";
// eslint-disable-next-line
import { motion, AnimatePresence } from "framer-motion";
import vehicleService from "../../services/vehicle.service";
import { TYPESTACHE, DIRECTIONS } from "../../utils/constants";
import toast from "react-hot-toast";

const TaskForm = ({ onClose, onSubmit, loading, taskToEdit }) => {
  const [vehicles, setVehicles] = useState([]);

  // 1. Déterminer si le lieu est standard ou custom
  const isLieuStandard =
    taskToEdit?.lieu && DIRECTIONS.includes(taskToEdit.lieu);

  // State pour afficher l'input "Autre"
  const [isCustomLieu, setIsCustomLieu] = useState(() => {
    if (!taskToEdit) return false;
    return !isLieuStandard && taskToEdit.lieu !== "";
  });

  // ✅ CORRECTION ICI : INITIALISATION DIRECTE (Plus de useEffect)
  const [formData, setFormData] = useState({
    titre: taskToEdit?.titre || "",
    description: taskToEdit?.description || "",
    type: taskToEdit?.type || "Formateur",
    nature: taskToEdit?.nature || "Particulière",

    // Formatage Date
    date_debut: taskToEdit?.date_debut
      ? format(new Date(taskToEdit.date_debut), "yyyy-MM-dd")
      : "",
    date_fin: taskToEdit?.date_fin
      ? format(new Date(taskToEdit.date_fin), "yyyy-MM-dd")
      : "",

    // Ajout Heures
    heure_debut: taskToEdit?.heure_debut || "09:00",
    heure_fin: taskToEdit?.heure_fin || "17:00",

    lieu: taskToEdit?.lieu || "",

    // Formatage Array -> String
    specialites: taskToEdit?.specialites
      ? taskToEdit.specialites.join(", ")
      : "",

    grade_requis: taskToEdit?.grade_requis || "",
    remuneree: taskToEdit?.remuneree || false,

    // Véhicule Logic
    vehicule_necessaire: taskToEdit?.vehicule_necessaire || false,
    attribution_vehicule: taskToEdit?.attribution_vehicule || "Individuelle",
    vehicule: taskToEdit?.vehicule?._id || "",

    nombre_places: taskToEdit?.nombre_places || 1,
    fichier: null, // On ne peut pas pré-remplir un file input pour sécurité
  });

  /// Charger les véhicules
  useEffect(() => {
    const loadVehicles = async () => {
      try {
        const response = await vehicleService.getVehicles();

        console.log("📦 Réponse brute Backend:", response); // باش تشوف شنو جاي

        // 1. استخراج الـ Array الصحيحة
        let allVehicles = [];
        if (Array.isArray(response)) {
          allVehicles = response;
        } else if (response.vehicles && Array.isArray(response.vehicles)) {
          allVehicles = response.vehicles; // ✅ هادي هي الحالة ديالك
        } else if (response.data && Array.isArray(response.data)) {
          allVehicles = response.data;
        }

        console.log("🚗 Liste extraite:", allVehicles);

        // 2. الفيلتر (Filter)
        const available = allVehicles.filter((v) => {
          // أ. واش الطوموبيل متوفرة ومزيانة؟
          const isAvailable = v.disponible === true && v.etat === "Bon";

          // ب. واش هي نيت اللي ديجا ختارينا (في حالة التعديل)
          const isCurrent = taskToEdit && v._id === taskToEdit.vehicule?._id;

          return isAvailable || isCurrent;
        });

        setVehicles(available);
      } catch (err) {
        console.error("❌ Erreur chargement véhicules:", err);
        setVehicles([]);
      }
    };
    loadVehicles();
  }, [taskToEdit]);

  // 🔥 HANDLER POUR LE LIEU
  const handleLieuChange = (e) => {
    const value = e.target.value;
    if (value === "Autre") {
      setIsCustomLieu(true);
      setFormData({ ...formData, lieu: "" }); // Vider pour écrire
    } else {
      setIsCustomLieu(false);
      setFormData({ ...formData, lieu: value });
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    if (type === "file") {
      setFormData({ ...formData, [name]: files[0] });
    } else if (type === "checkbox") {
      setFormData({ ...formData, [name]: checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const specsArray = formData.specialites
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== "");

    // Validation 1: Nature / Spécialités
    if (formData.nature === "Particulière" && specsArray.length !== 1) {
      return toast.error(
        "Une tâche 'Particulière' doit avoir UNE SEULE spécialité.",
      );
    }
    if (formData.nature === "Commune" && specsArray.length < 2) {
      return toast.error(
        "Une tâche 'Commune' doit avoir AU MOINS DEUX spécialités.",
      );
    }

    // Validation 2: Dates (If bou7dha bach dima t-testa)
    if (new Date(formData.date_fin) < new Date(formData.date_debut)) {
      return toast.error(
        "La date de fin ne peut pas être inférieure à la date de début !",
      );
    }

    // 3. Préparation FormData
    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      if (key === "fichier" && formData[key]) {
        data.append("fichier", formData[key]);
      } else {
        data.append(key, formData[key]);
      }
    });

    onSubmit(data);
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden border border-white/50 flex flex-col max-h-[90vh]"
      >
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
          <h2 className="text-xl font-bold text-slate-800">
            {taskToEdit ? "Modifier la mission" : "Nouvelle Mission"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-red-50 hover:text-red-500 rounded-full transition"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-8 overflow-y-auto flex-1 space-y-6"
        >
          {/* 1. Infos Base */}
          <div className="grid grid-cols-2 gap-6">
            <div className="col-span-2">
              <label className="label-hot">Titre de la mission</label>
              <div className="relative">
                <FileText className="icon-input" size={18} />
                <input
                  name="titre"
                  value={formData.titre}
                  onChange={handleChange}
                  className="input-hot !pl-12"
                  placeholder="Ex: Audit Financier Agence Rabat"
                  required
                />
              </div>
            </div>

            <div className="col-span-2">
              <label className="label-hot">Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="input-hot w-full min-h-[100px]"
                placeholder="Détails de la mission..."
              />
            </div>

            <div>
              <label className="label-hot">Type</label>
              <div className="relative">
                <Briefcase className="icon-input" size={18} />
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  className="input-hot !pl-12 appearance-none"
                >
                  <option value="Tous">-- Sélectionner un type --</option>
                  {/* 👇 UTILISATION DE LA LISTE OFFICIELLE */}
                  {TYPESTACHE.map((type, index) => (
                    <option key={index} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 🔥 LIEU / DIRECTION (SELECT + INPUT) 🔥 */}
            <div>
              <label className="label-hot">Lieu / Direction</label>
              <div className="relative">
                <MapPin className="icon-input" size={18} />

                {/* SELECT */}
                <select
                  value={isCustomLieu ? "Autre" : formData.lieu}
                  onChange={handleLieuChange}
                  className="input-hot !pl-12 appearance-none cursor-pointer bg-white"
                >
                  <option value="">-- Choisir une ligne --</option>
                  {DIRECTIONS.map((dir, idx) => (
                    <option key={idx} value={dir}>
                      {dir}
                    </option>
                  ))}
                  <option value="Autre" className="font-bold text-indigo-600">
                    + Autre (Préciser)
                  </option>
                </select>
              </div>

              {/* INPUT SI AUTRE */}
              <AnimatePresence>
                {isCustomLieu && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <div className="relative mt-2">
                      <Edit3 className="icon-input text-indigo-500" size={18} />
                      <input
                        name="lieu"
                        value={formData.lieu}
                        onChange={handleChange}
                        className="input-hot !pl-12 border-indigo-300"
                        placeholder="Précisez le lieu..."
                        autoFocus
                        required
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Dates et Heures */}
          <div className="grid grid-cols-2 gap-6 p-4 bg-indigo-50/50 rounded-xl border border-indigo-100">
            {/* Début */}
            <div className="space-y-2">
              <label className="label-hot">Début (Date & Heure)</label>
              <div className="flex gap-2">
                <input
                  type="date"
                  name="date_debut"
                  value={formData.date_debut}
                  onChange={handleChange}
                  className="input-hot flex-1"
                  required
                />
                <input
                  type="time"
                  name="heure_debut"
                  value={formData.heure_debut}
                  onChange={handleChange}
                  className="input-hot w-24"
                  required
                />
              </div>
            </div>

            {/* Fin */}
            <div className="space-y-2">
              <label className="label-hot">Fin (Date & Heure)</label>
              <div className="flex gap-2">
                <input
                  type="date"
                  name="date_fin"
                  value={formData.date_fin}
                  onChange={handleChange}
                  className="input-hot flex-1"
                  required
                />
                <input
                  type="time"
                  name="heure_fin"
                  value={formData.heure_fin}
                  onChange={handleChange}
                  className="input-hot w-24"
                  required
                />
              </div>
            </div>
          </div>

          {/* 3. Critères */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="label-hot">Nature</label>
              <select
                name="nature"
                value={formData.nature}
                onChange={handleChange}
                className="input-hot"
              >
                <option value="Particulière">
                  Particulière (1 Spécialité)
                </option>
                <option value="Commune">Commune (Plusieurs)</option>
              </select>
            </div>

            <div>
              <label className="label-hot">Spécialités (virgules)</label>
              <input
                name="specialites"
                value={formData.specialites}
                onChange={handleChange}
                className="input-hot"
                placeholder={
                  formData.nature === "Particulière"
                    ? "Ex: Finance"
                    : "Ex: Finance, Audit"
                }
                required
              />
              {/* Message d'aide */}
              <p className="text-[10px] text-slate-400 mt-1 ml-1">
                {formData.nature === "Particulière"
                  ? "Saisissez une seule spécialité."
                  : "Séparez les spécialités par des virgules."}
              </p>
            </div>
            <div>
              <label className="label-hot">Grade Requis (Optionnel)</label>
              <select
                name="grade_requis"
                value={formData.grade_requis}
                onChange={handleChange}
                className="input-hot"
              >
                <option value="">Tous</option>
                <option value="A">Grade A</option>
                <option value="B">Grade B</option>
                <option value="C">Grade C</option>
              </select>
            </div>
            <div>
              <label className="label-hot">Nombre de places</label>
              <input
                type="number"
                name="nombre_places"
                value={formData.nombre_places}
                onChange={handleChange}
                className="input-hot"
                min="1"
              />
            </div>
          </div>

          {/* 4. Options */}
          <div className="flex gap-8 py-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="remuneree"
                checked={formData.remuneree}
                onChange={handleChange}
                className="w-5 h-5 text-indigo-600 rounded"
              />
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <DollarSign size={16} className="text-green-600" /> Rémunérée
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="vehicule_necessaire"
                checked={formData.vehicule_necessaire}
                onChange={handleChange}
                className="w-5 h-5 text-indigo-600 rounded"
              />
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <Car size={16} className="text-blue-600" /> Véhicule Nécessaire
              </span>
            </label>
          </div>

          {/* Véhicule */}
          {formData.vehicule_necessaire && (
            <div className="animate-fade-in grid grid-cols-2 gap-4">
              <div>
                <label className="label-hot">Type d'attribution</label>
                <select
                  name="attribution_vehicule"
                  value={formData.attribution_vehicule}
                  onChange={handleChange}
                  className="input-hot"
                >
                  <option value="Individuelle">Individuelle</option>
                  <option value="Partagée">Partagée</option>
                </select>
              </div>

              <div>
                <label className="label-hot">
                  Choisir un véhicule (Optionnel)
                </label>
                <select
                  name="vehicule"
                  value={formData.vehicule}
                  onChange={handleChange}
                  className="input-hot"
                >
                  <option value="">-- Automatique ou Sélectionner --</option>
                  {vehicles.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.marque} {v.modele} ({v.matricule})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* 5. Fichier */}
          <div>
            <label className="label-hot">Fichier Administratif (PDF)</label>
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:bg-slate-50 transition cursor-pointer relative">
              <input
                type="file"
                name="fichier"
                accept="application/pdf"
                onChange={handleChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <UploadCloud className="mx-auto h-8 w-8 text-indigo-400 mb-2" />
              <p className="text-sm text-slate-600">
                {formData.fichier
                  ? formData.fichier.name
                  : "Cliquez pour uploader un PDF"}
              </p>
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
                  <Save size={18} /> {taskToEdit ? "Mettre à jour" : "Créer"}
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default TaskForm;
