import { useState, useEffect } from "react";
import api from "../../services/api";
import toast from "react-hot-toast";
import {
  Sliders,
  Save,
  RefreshCw,
  Cpu,
  BellRing,
  ShieldAlert,
  Zap,
} from "lucide-react";
// eslint-disable-next-line
import { motion } from "framer-motion";

const Settings = () => {
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState({
    max_missions_simultanees: 3,
    poids_specialite: 50,
    poids_diplome: 30,
    poids_historique: 20,
    maintenance_mode: false, // (Dummy pour l'instant)
  });

  useEffect(() => {
    api
      .get("/settings")
      .then((res) => {
        // On fusionne avec les defaults pour éviter les erreurs si la DB est vide
        setConfig((prev) => ({ ...prev, ...res.data }));
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.put("/settings", config);
      toast.success("Configuration système mise à jour !");
    } catch {
      toast.error("Erreur sauvegarde");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (!confirm("Réinitialiser les valeurs par défaut ?")) return;
    setConfig({
      max_missions_simultanees: 3,
      poids_specialite: 50,
      poids_diplome: 30,
      poids_historique: 20,
      maintenance_mode: false,
    });
  };

  // Helper pour Slider
  const RangeSlider = ({ label, value, field, color }) => (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <label className="text-sm font-bold text-slate-600">{label}</label>
        <span
          className={`text-xs font-bold px-2 py-1 rounded-md bg-${color}-50 text-${color}-600`}
        >
          {value} pts
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        className={`w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-${color}-600`}
        value={value}
        onChange={(e) =>
          setConfig({ ...config, [field]: parseInt(e.target.value) })
        }
      />
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Sliders className="text-indigo-600" /> Paramétrage Système
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Configurez le comportement de l'IA et du système.
          </p>
        </div>
        <button
          onClick={handleReset}
          className="text-slate-400 hover:text-slate-600 flex items-center gap-1 text-sm font-medium transition"
        >
          <RefreshCw size={14} /> Réinitialiser
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* CARTE 1 : INTELLIGENCE ARTIFICIELLE */}
        <div className="glass-panel p-8 rounded-3xl border border-indigo-100 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Cpu size={120} />
          </div>

          <h3 className="text-lg font-bold text-indigo-800 mb-6 flex items-center gap-2">
            <Zap size={20} className="fill-indigo-600" /> Calibrage de l'IA
          </h3>

          <div className="space-y-8 relative z-10">
            <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100">
              <label className="block text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">
                Seuil de Surcharge
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="number"
                  className="input-hot w-24 text-center font-bold text-lg"
                  value={config.max_missions_simultanees}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      max_missions_simultanees: e.target.value,
                    })
                  }
                />
                <p className="text-xs text-slate-500 flex-5">
                  Nombre max de missions simultanées avant que l'IA considère un
                  auditeur comme "Surchargé".
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <RangeSlider
                label="Poids : Spécialité (Compétence)"
                value={config.poids_specialite}
                field="poids_specialite"
                color="indigo"
              />
              <RangeSlider
                label="Poids : Diplômes (Profil)"
                value={config.poids_diplome}
                field="poids_diplome"
                color="purple"
              />
              <RangeSlider
                label="Poids : Historique (Expérience)"
                value={config.poids_historique}
                field="poids_historique"
                color="blue"
              />
            </div>
          </div>
        </div>

        {/* CARTE 2 : PRÉFÉRENCES SYSTÈME */}
        <div className="space-y-8">
          <div className="glass-panel p-8 rounded-3xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-700 mb-6 flex items-center gap-2">
              <ShieldAlert size={20} /> Préférences Générales
            </h3>

            <div className="space-y-4">
              {/* Toggle Maintenance */}
              <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-100 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 text-red-600 rounded-lg">
                    <ShieldAlert size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-700 text-sm">
                      Mode Maintenance
                    </p>
                    <p className="text-xs text-slate-400">
                      Bloquer l'accès aux auditeurs
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.maintenance_mode}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        maintenance_mode: e.target.checked,
                      })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div>
                </label>
              </div>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className="btn-primary w-full py-4 text-lg shadow-xl shadow-indigo-200"
          >
            {loading ? (
              "Sauvegarde..."
            ) : (
              <>
                <Save size={20} /> Appliquer les changements
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
