import { useState, useEffect, useContext, useMemo } from "react";
import taskService from "../../services/task.service";
import AuthContext from "../../context/AuthContext";
import SocketContext from "../../context/SocketContext";
import TaskForm from "../../components/forms/TaskForm";
import { TYPESTACHE } from "../../utils/constants";
import { exportToExcel } from "../../utils/exportToExcel";
import { exportToPDF } from "../../utils/exportToPDF";
import YearContext from "../../context/YearContext";
import SkeletonCard from "../../components/common/SkeletonCard";

import {
  Plus,
  Calendar,
  MapPin,
  FileText,
  ChevronRight,
  Filter,
  Search,
  Briefcase,
  FileSpreadsheet,
  DollarSign,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { format } from "date-fns";

const Tasks = () => {
  const { user } = useContext(AuthContext);
  const socket = useContext(SocketContext);
  const { selectedYear } = useContext(YearContext);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState("Tous");

  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get("q") || "";

  const [typeFilter, settypeFilter] = useState("Tous");

  const handleExport = (type) => {
    // ===============================
    // 1. DÉTERMINER LABEL ET VALEUR (POUR PDF & FILTRE)
    // ===============================
    let timeKey = "PÉRIODE"; // Par défaut
    let timeValue = "Global";

    // Variable pour le nom du fichier
    let fileSuffix = "global";

    if (dateFrom && dateTo) {
      // Cas : Date Range
      timeKey = "PÉRIODE";
      const from = format(new Date(dateFrom), "dd/MM/yy");
      const to = format(new Date(dateTo), "dd/MM/yy");
      timeValue = `${from} à ${to}`;
      fileSuffix = `${dateFrom}_to_${dateTo}`;
    } else if (selectedYear) {
      // Cas : Année
      timeKey = "ANNÉE";
      timeValue = selectedYear.toString(); // Hna ghi r-reqm (ex: "2026")
      fileSuffix = selectedYear;
    }

    // ===============================
    // 2. DATA EXPORT
    // ===============================
    const dataExport = filteredTasks.map((t) => ({
      titre: t.titre,
      type: t.type,
      lieu: t.lieu,
      dates: `${format(new Date(t.date_debut), "dd/MM/yy")} - ${format(
        new Date(t.date_fin),
        "dd/MM/yy"
      )}`,
      equipe: t.assignedTo.map((u) => u.nom).join(", ") || "Aucun",
      statut: t.status,
    }));

    // ===============================
    // 3. EXPORT EXCEL
    // ===============================
    if (type === "excel") {
      const cols = [
        { header: "Titre", key: "titre", width: 30 },
        { header: "Type", key: "type", width: 15 },
        { header: "Lieu", key: "lieu", width: 20 },
        { header: "Dates", key: "dates", width: 25 },
        { header: "Equipe", key: "equipe", width: 30 },
        { header: "Statut", key: "statut", width: 15 },
      ];

      exportToExcel(dataExport, cols, `Liste_Taches_${fileSuffix}`);

      toast.success("Excel téléchargé");
      return;
    }

    // ===============================
    // 4. EXPORT PDF
    // ===============================

    // Hna kan-bniw l-objet summary b daka' (intelligence)
    const summary = {
      [timeKey]: timeValue, // <--- Hna fin kytbddel l-titre (ANNÉE wla PÉRIODE)
      "Total Missions": filteredTasks.length,
      Terminées: filteredTasks.filter((t) => t.status === "Terminé").length,
      "En Cours": filteredTasks.filter(
        (t) => t.status === "Affecté" || t.status === "Accepté"
      ).length,
      "En Attente": filteredTasks.filter((t) => t.status === "En Attente")
        .length,
    };

    const headers = ["Titre", "Type", "Lieu", "Dates", "Equipe", "Statut"];
    const rows = dataExport.map((d) => [
      d.titre,
      d.type,
      d.lieu,
      d.dates,
      d.equipe,
      d.statut,
    ]);

    exportToPDF(
      `État d'Avancement des Missions`,
      headers,
      rows,
      `Missions_Rapport_${fileSuffix}`,
      summary
    );

    toast.success("PDF téléchargé");
  };

  // 1. Initial Load
  const fetchTasks = async () => {
    setLoading(true);
    try {
      // ⚠️ T2akked anna taskService.getTasks(year, page) mktouba f services
      const data = await taskService.getTasks(
        selectedYear,
        currentPage,
        dateFrom,
        dateTo
      );

      // ✅ Sécurité: On vérifie si c'est bien l'objet paginé
      if (data && data.tasks) {
        setTasks(data.tasks);
        setTotalPages(data.pages);
      } else {
        setTasks([]); // Fallback
      }
    } catch {
      toast.error("Erreur chargement missions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [selectedYear, currentPage, dateFrom, dateTo]);

  // 2. Socket Listener
  useEffect(() => {
    if (!socket) return;
    const handleCreate = (newTask) => {
      setTasks((prev) => [newTask, ...prev]);
      if (user && user.role === "Auditeur")
        toast.success("Nouvelle mission !", { icon: "📬" });
    };
    const handleUpdate = (updatedTask) => {
      setTasks((prev) =>
        prev.map((t) => (t._id === updatedTask._id ? updatedTask : t))
      );
    };
    const handleDelete = (data) => {
      const deletedId = data.id || data;
      const deletedTitle = data.titre || "Une mission";
      const actionBy = data.actionBy; // <--- Jibna l-ID

      // Mise à jour du tableau (هادي ديرها ديما باش تختفي التاش)
      setTasks((prev) => prev.filter((t) => t._id !== deletedId));

      // 🔥 FIX: Affiche Toast GHIR ILA MACHI ANA li msa7t
      if (user && actionBy !== user._id) {
        toast.error(`Mission supprimée : ${deletedTitle}`, {
          icon: "🗑️",
          style: { background: "#fff0f0", color: "#d32f2f" },
        });
      }
    };
    socket.on("task_created", handleCreate);
    socket.on("task_updated", handleUpdate);
    socket.on("task_deleted", handleDelete);
    return () => {
      socket.off("task_created", handleCreate);
      socket.off("task_updated", handleUpdate);
      socket.off("task_deleted", handleDelete);
    };
  }, [socket, user]);

  const handleCreate = async (formData) => {
    try {
      await taskService.createTask(formData);
      setShowModal(false);
    } catch {
      toast.error("Erreur création");
    }
  };

  // 🔥 3. FILTRAGE GLOBAL (Status + Recherche) 🔥
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const statusMatch = filter === "Tous" ? true : t.status === filter;
      const typeMatch = typeFilter === "Tous" ? true : t.type === typeFilter;
      if (!searchQuery) return statusMatch && typeMatch;
      const q = searchQuery.toLowerCase();
      const titleMatch = t.titre?.toLowerCase().includes(q);
      const placeMatch = t.lieu?.toLowerCase().includes(q);
      return statusMatch && typeMatch && (titleMatch || placeMatch);
    });
  }, [tasks, filter, typeFilter, searchQuery]);

  const handleDateFromChange = (e) => {
    const val = e.target.value;
    if (dateTo && new Date(val) > new Date(dateTo)) {
      toast.error("Date de début invalide");
      return;
    }
    setDateFrom(val);
  };

  const handleDateToChange = (e) => {
    const val = e.target.value;
    if (dateFrom && new Date(val) < new Date(dateFrom)) {
      toast.error("Date de fin ne peut pas être avant la date de début");
      return;
    }
    setDateTo(val);
  };
  // Helper Badge
  const getStatusBadge = (status) => {
    const styles = {
      "En Attente": "bg-amber-100 text-amber-700",
      Affecté: "bg-blue-100 text-blue-700",
      Accepté: "bg-emerald-100 text-emerald-700",
      Refusé: "bg-red-100 text-red-700",
      Terminé: "bg-slate-100 text-slate-700",
    };
    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-bold ${
          styles[status] || "bg-gray-100"
        }`}
      >
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Missions & Tâches
          </h1>
          <p className="text-slate-500 text-sm">Suivi des missions d'audit.</p>
        </div>
        <button
          onClick={() => handleExport("excel")}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-sm font-bold hover:bg-emerald-100 hover:shadow-md transition-all active:scale-95"
        >
          <FileSpreadsheet size={18} /> Export Excel
        </button>
        <button
          onClick={() => handleExport("pdf")}
          className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm font-bold hover:bg-rose-100 hover:shadow-md transition-all active:scale-95"
        >
          <FileText size={18} /> Export PDF
        </button>
        <div className="flex gap-3 items-center">
          {/* Bouton Effacer Recherche */}
          {searchQuery && (
            <Link
              to="/tasks"
              className="text-sm text-red-500 hover:underline flex items-center gap-1 bg-red-50 px-3 py-1 rounded-full border border-red-100"
            >
              <Search size={14} /> Effacer "{searchQuery}"
            </Link>
          )}
          <div className="relative">
            <Filter
              className="absolute left-3 top-2.5 text-gray-400"
              size={16}
            />
            <select
              value={typeFilter}
              onChange={(e) => settypeFilter(e.target.value)}
              className="pl-10 pr-8 py-2 rounded-xl border border-gray-200 bg-white text-sm text-slate-600 focus:ring-2 focus:ring-indigo-100 cursor-pointer appearance-none"
            >
              <option value="Tous">Toutes les types</option>
              {/* 👇 UTILISATION DE LA LISTE OFFICIELLE */}
              {TYPESTACHE.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {/* Filtre Dropdown */}
          <div className="relative">
            <Filter
              className="absolute left-3 top-2.5 text-gray-400"
              size={16}
            />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-indigo-100 cursor-pointer text-sm"
            >
              <option value="Tous">Tous les statuts</option>
              <option value="En Attente">En Attente</option>
              <option value="Affecté">Affecté</option>
              <option value="Accepté">Accepté</option>
              <option value="Terminé">Terminé</option>
            </select>
          </div>

          {/* Bouton Créer */}
          {user?.role !== "Auditeur" && (
            <button
              onClick={() => setShowModal(true)}
              className="btn-primary w-auto px-5 shadow-lg shadow-indigo-200"
            >
              <Plus size={20} /> Nouvelle Mission
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 w-fit mb-4">
        <span className="text-xs font-bold text-slate-400 uppercase ml-2">
          Période:
        </span>
        <input
          type="date"
          className="input-hot py-1 px-2 text-xs w-32 border-none bg-slate-50"
          value={dateFrom}
          onChange={handleDateFromChange}
        />
        <span className="text-slate-400">-</span>
        <input
          type="date"
          className="input-hot py-1 px-2 text-xs w-32 border-none bg-slate-50"
          value={dateTo}
          onChange={handleDateToChange}
        />
        {(dateFrom || dateTo) && (
          <button
            onClick={() => {
              setDateFrom("");
              setDateTo("");
            }}
            className="text-xs text-red-500 hover:underline px-2"
          >
            Reset
          </button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center p-10 text-slate-400 glass-panel rounded-2xl">
          Aucun Missions trouvé.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* ⚠️ HNA STA3MELT filteredTasks (Machi filteredStatusTasks) */}
          {filteredTasks.map((task) => (
            <div
              key={task._id}
              className="glass-panel p-6 rounded-2xl border border-white/60 dark:border-slate-700 hover:shadow-xl transition-all"
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  {getStatusBadge(task.status)}
                  <span className="text-slate-400 text-xs font-mono">
                    ID: {task._id.slice(-6)}
                  </span>
                </div>

                <h3
                  className="text-lg font-bold text-slate-800 mb-2 truncate"
                  title={task.titre}
                >
                  {task.titre}
                </h3>

                <div className="space-y-2 text-sm text-slate-600 mb-6">
                  <div className="flex items-center gap-2">
                    <FileText size={16} className="text-indigo-400" />{" "}
                    <span>{task.type}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin size={16} className="text-red-400" />{" "}
                    <span>{task.lieu}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-green-400" />{" "}
                    <span>
                      {format(new Date(task.date_debut), "dd MMM")} à{" "}
                      {task.heure_debut} ➝{" "}
                      {format(new Date(task.date_fin), "dd MMM yyyy")} à{" "}
                      {task.heure_fin}
                    </span>
                  </div>
                  <span className="flex items-center gap-2 font-medium text-slate-700">
                    <DollarSign size={16} className="text-green-600" />{" "}
                    Rémunérée: {task.remuneree ? "Oui" : "Non"}
                  </span>
                  <div className="col-span-1 md:col-span-2 mt-4 p-4 bg-slate-50 rounded-xl">
                    <h4 className="font-bold text-slate-500 text-xs uppercase mb-2">
                      Description
                    </h4>
                    <p className="leading-relaxed">
                      {task.description || "Aucune description."}
                    </p>
                  </div>
                  <div className="col-span-1 md:col-span-2 mt-4 p-4 bg-slate-50 rounded-xl">
                    <h4 className="font-bold text-slate-500 text-xs uppercase mb-2">
                      Date de création
                    </h4>
                    <p className="leading-relaxed">
                      {task.createdAt
                        ? format(new Date(task.createdAt), "dd/MM/yyyy à HH:mm")
                        : "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div className="flex -space-x-2">
                  {task.assignedTo?.length > 0 ? (
                    task.assignedTo.map((u) => (
                      <div
                        key={u._id}
                        title={u.nom}
                        className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs border-2 border-white font-bold"
                      >
                        {u.nom.charAt(0)}
                      </div>
                    ))
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs border-2 border-white font-bold">
                      A
                    </div>
                  )}
                </div>

                <Link
                  to={`/tasks/${task._id}`}
                  className="text-indigo-600 hover:text-indigo-800 font-medium text-sm flex items-center gap-1"
                >
                  Détails <ChevronRight size={16} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* BARRE DE PAGINATION */}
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

      {showModal && (
        <TaskForm
          onClose={() => setShowModal(false)}
          onSubmit={handleCreate}
          loading={loading}
        />
      )}
    </div>
  );
};

export default Tasks;
