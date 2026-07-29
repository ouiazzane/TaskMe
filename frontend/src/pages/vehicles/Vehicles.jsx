import { useState, useEffect, useContext } from "react";
import vehicleService from "../../services/vehicle.service";
import AuthContext from "../../context/AuthContext";
import VehicleForm from "../../components/forms/VehicleForm";
import SocketContext from "../../context/SocketContext";
import { exportToExcel } from "../../utils/exportToExcel";
import { exportToPDF } from "../../utils/exportToPDF";
import SkeletonVehicle from "../../components/common/SkeletonVehicle";
import {
  Plus,
  Edit2,
  Trash2,
  Car,
  AlertTriangle,
  CheckCircle,
  Search,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";

const Vehicles = () => {
  const { user } = useContext(AuthContext);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // 🔥 PAGINATION STATES
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const socket = useContext(SocketContext);

  const handleExport = (type) => {
    const dataExport = vehicles.map((v) => ({
      matricule: v.matricule,
      info: `${v.marque} ${v.modele}`,
      etat: v.etat,
      dispo: v.disponible ? "Oui" : "Non",
    }));

    if (type === "excel") {
      const cols = [
        { header: "Matricule", key: "matricule", width: 20 },
        { header: "Véhicule", key: "info", width: 25 },
        { header: "État", key: "etat", width: 15 },
        { header: "Disponible", key: "dispo", width: 15 },
      ];
      exportToExcel(dataExport, cols, "Parc_Auto");
    } else {
      // 🔥 RESUME FLOTTE
      const summary = {
        "Total Véhicules": vehicles.length,
        Disponibles: vehicles.filter((v) => v.disponible).length,
        "En Mission": vehicles.filter((v) => !v.disponible).length,
        "En Panne": vehicles.filter((v) => v.etat === "Panne").length,
        "En Maintenance": vehicles.filter((v) => v.etat === "maintenance")
          .length,
      };

      const headers = ["Matricule", "Véhicule", "État", "Disponibilité"];
      const rows = dataExport.map((d) => [
        d.matricule,
        d.info,
        d.etat,
        d.dispo,
      ]);

      exportToPDF(
        "État du Parc Automobile",
        headers,
        rows,
        "Vehicules_Rapport",
        summary
      );
    }
    toast.success("Rapport généré");
  };

  // 🔥 AJOUTER CE BLOC POUR LE TEMPS RÉEL
  useEffect(() => {
    if (!socket) return;

    // Backend sifet signal "vehicle_updated" (m3a create/delete task)
    // Hna kan-3awdu n-chargiw data bach n-jib l-état jdid (Simple & Sûr)
    const handleRefresh = () => {
      fetchVehicles();
    };

    socket.on("vehicle_updated", handleRefresh);

    return () => {
      socket.off("vehicle_updated", handleRefresh);
    };
  }, [socket]);

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const data = await vehicleService.getVehicles(currentPage);
      setVehicles(data.vehicles || []);
      setTotalPages(data.pages);
    } catch {
      toast.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleSave = async (data) => {
    try {
      if (editingVehicle) {
        await vehicleService.updateVehicle(editingVehicle._id, data);
        toast.success("Véhicule mis à jour");
      } else {
        await vehicleService.addVehicle(data);
        toast.success("Véhicule ajouté");
      }
      setShowModal(false);
      fetchVehicles();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Voulez-vous vraiment supprimer ce véhicule ?")) return;
    try {
      await vehicleService.deleteVehicle(id);
      toast.success("Véhicule supprimé");
      fetchVehicles();
    } catch {
      toast.error("Erreur suppression");
    }
  };

  const filtered = vehicles.filter(
    (v) =>
      v.matricule.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.marque.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => handleExport("excel")}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-sm font-bold hover:bg-emerald-100 transition shadow-sm"
          >
            <FileSpreadsheet size={18} /> Excel
          </button>
          <button
            onClick={() => handleExport("pdf")}
            className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm font-bold hover:bg-rose-100 transition shadow-sm"
          >
            <FileText size={18} /> PDF
          </button>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Parc Automobile</h1>
          <p className="text-slate-500 text-sm">
            Gestion de la flotte et des disponibilités.
          </p>
        </div>

        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:flex-none">
            <Search className="absolute left-3 top-3 text-gray-400" size={18} />
            <input
              type="text"
              className="pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-100 w-full md:w-64"
              placeholder="Chercher matricule..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {user?.role !== "Auditeur" && (
            <button
              onClick={() => {
                setEditingVehicle(null);
                setShowModal(true);
              }}
              className="btn-primary w-auto px-4 py-2.5 shadow-lg shadow-blue-200"
            >
              <Plus size={20} />{" "}
              <span className="hidden sm:inline">Ajouter</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid: Skeleton ou Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <SkeletonVehicle key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center p-10 text-slate-400 glass-panel rounded-2xl">
          Aucun véhicule trouvé.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((v) => (
              <div
                key={v._id}
                className="glass-panel p-6 rounded-2xl border border-white/60 hover:shadow-2xl transition-all group relative"
              >
                {/* Edit Button (Absolute) */}
                {user?.role !== "Auditeur" && (
                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => {
                        setEditingVehicle(v);
                        setShowModal(true);
                      }}
                      className="p-2 bg-white rounded-lg text-slate-400 hover:text-indigo-600 shadow-sm"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(v._id)}
                      className="p-2 bg-white rounded-lg text-slate-400 hover:text-red-600 shadow-sm"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}

                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                    <Car size={28} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">
                      {v.marque} {v.modele}
                    </h3>
                    <p className="text-sm font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md inline-block mt-1">
                      {v.matricule}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-100">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      État
                    </span>
                    <div
                      className={`flex items-center gap-1.5 text-sm font-medium
                    ${v.etat === "Bon" ? "text-green-600" : "text-amber-600"}`}
                    >
                      {v.etat === "Bon" ? (
                        <CheckCircle size={14} />
                      ) : (
                        <AlertTriangle size={14} />
                      )}
                      {v.etat}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Disponibilité
                    </span>
                    <span
                      className={`text-xs font-bold px-2 py-1 rounded-full border 
                    ${
                      v.disponible
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-red-50 text-red-700 border-red-200"
                    }`}
                    >
                      {v.disponible ? "DISPONIBLE" : "OCCUPÉ"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* 🔥 PAGINATION BAR 🔥 */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-12">
              {[...Array(totalPages).keys()].map((n) => (
                <button
                  key={n + 1}
                  onClick={() => {
                    setCurrentPage(n + 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`w-10 h-10 rounded-xl font-bold transition-all ${
                    currentPage === n + 1
                      ? "bg-indigo-600 text-white shadow-lg scale-110"
                      : "bg-white text-slate-400 border border-slate-100 hover:bg-indigo-50"
                  }`}
                >
                  {n + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {showModal && (
        <VehicleForm
          vehicleToEdit={editingVehicle}
          onClose={() => setShowModal(false)}
          onSubmit={handleSave}
        />
      )}
    </div>
  );
};

export default Vehicles;
