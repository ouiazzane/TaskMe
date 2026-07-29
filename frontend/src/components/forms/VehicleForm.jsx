import { useState } from "react"; 
import { X, Save, Car, Hash, Wrench } from "lucide-react";
// eslint-disable-next-line
import { motion } from "framer-motion";

const VehicleForm = ({ vehicleToEdit, onClose, onSubmit, loading }) => {
  // ✅ INITIALISATION DIRECTE (Hna l-7all)
  // Kan-3mmru State nichan b dakchi li ja f vehicleToEdit
  const [formData, setFormData] = useState({
    matricule: vehicleToEdit?.matricule || "",
    marque: vehicleToEdit?.marque || "",
    modele: vehicleToEdit?.modele || "",
    etat: vehicleToEdit?.etat || "Bon",
    // Bnsba l boolean, khassna n-checkiw undefined hit false || true = true (ghalat)
    disponible:
      vehicleToEdit?.disponible !== undefined ? vehicleToEdit.disponible : true,
  });

  const handleChange = (e) => {
    const value =
      e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-white/50"
      >
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-xl font-bold text-slate-800">
            {vehicleToEdit ? "Modifier Véhicule" : "Nouveau Véhicule"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-red-50 hover:text-red-500 rounded-full transition"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {/* Matricule */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">
              Matricule
            </label>
            <div className="relative">
              <Hash
                className="absolute left-4 top-3.5 text-indigo-400"
                size={18}
              />
              <input
                name="matricule"
                value={formData.matricule}
                onChange={handleChange}
                className="input-hot !pl-12 font-mono"
                placeholder="Ex: 12345-A-6"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Marque */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                Marque
              </label>
              <div className="relative">
                <Car
                  className="absolute left-4 top-3.5 text-blue-400"
                  size={18}
                />
                <input
                  name="marque"
                  value={formData.marque}
                  onChange={handleChange}
                  className="input-hot !pl-12"
                  placeholder="Dacia"
                  required
                />
              </div>
            </div>
            {/* Modèle */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                Modèle
              </label>
              <input
                name="modele"
                value={formData.modele}
                onChange={handleChange}
                className="input-hot"
                placeholder="Logan"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* État */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                État
              </label>
              <div className="relative">
                <Wrench
                  className="absolute left-4 top-3.5 text-amber-500"
                  size={18}
                />
                <select
                  name="etat"
                  value={formData.etat}
                  onChange={handleChange}
                  className="input-hot !pl-12 appearance-none cursor-pointer"
                >
                  <option value="Bon">Bon État</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Panne">En Panne</option>
                </select>
              </div>
            </div>

            {/* Disponibilité (Toggle) */}
            <div className="flex flex-col justify-center space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">
                Disponibilité
              </label>
              <label className="flex items-center gap-3 cursor-pointer p-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition">
                <input
                  type="checkbox"
                  name="disponible"
                  checked={formData.disponible}
                  onChange={handleChange}
                  className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <span
                  className={`text-sm font-medium ${
                    formData.disponible ? "text-green-600" : "text-red-500"
                  }`}
                >
                  {formData.disponible ? "Disponible" : "Occupé"}
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100"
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

export default VehicleForm;
