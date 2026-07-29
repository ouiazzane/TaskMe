import { useState, useEffect, useContext } from "react";
import AuthContext from "../../context/AuthContext";
import historyService from "../../services/history.service";
import SocketContext from "../../context/SocketContext";
import { exportToExcel } from "../../utils/exportToExcel";
import { exportToPDF } from "../../utils/exportToPDF";
import YearContext from "../../context/YearContext";
import {
  History as HistoryIcon,
  Clock,
  CheckCircle,
  FileText,
  Search,
  Download,
  Filter,
  PlusCircle,
  UserX,
  UserCheck,
  Trash2,
  FileSpreadsheet,
  RefreshCw,
  Star,
  AlertTriangle,
} from "lucide-react";
import { format } from "date-fns";
import toast from "react-hot-toast";

const HistoryPage = () => {
  const { user } = useContext(AuthContext);
  const { selectedYear } = useContext(YearContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("Tous");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const isAdmin = user?.role !== "Auditeur";
  const socket = useContext(SocketContext);

  const fetchData = async () => {
    try {
      const res = isAdmin
        ? await historyService.getGlobalHistory(selectedYear, dateFrom, dateTo)
        : await historyService.getMyHistory(selectedYear, dateFrom, dateTo);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [isAdmin, selectedYear, dateFrom, dateTo]);

  useEffect(() => {
    if (!socket) return;
    const handleRefresh = () => fetchData();
    socket.on("history_updated", handleRefresh);
    socket.on("task_updated", handleRefresh);
    return () => {
      socket.off("history_updated", handleRefresh);
      socket.off("task_updated", handleRefresh);
    };
  }, [socket]);

  const handleDelete = async (id) => {
    if (!confirm("Supprimer cette entrée ?")) return;
    try {
      await historyService.deleteLog(id);
      toast.success("Supprimé");
      fetchData();
    } catch {
      toast.error("Erreur");
    }
  };

  const handleClear = async () => {
    if (!confirm("Voulez-vous vraiment TOUT effacer ?")) return;
    try {
      await historyService.clearHistory();
      toast.success("Historique vidé");
      fetchData();
    } catch {
      toast.error("Erreur");
    }
  };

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

  const handleExport = (type) => {
    const sourceData = filteredLogs;

    // ===============================
    // 1. Déterminer le filtre affiché
    // ===============================
    let timeKey = "PÉRIODE"; // Par défaut
    let timeValue = "Global";
    const getFilterLabel = () => {
      if (dateFrom && dateTo) {
        // Ila kan date range
        timeKey = "PÉRIODE";
        const from = format(new Date(dateFrom), "dd/MM/yy");
        const to = format(new Date(dateTo), "dd/MM/yy");
        timeValue = `${from} à ${to}`;
      } else if (selectedYear) {
        // Ila kan ghir l3am
        timeKey = "ANNÉE";
        timeValue = selectedYear.toString();
      }
    };
    const filterLabel = getFilterLabel();

    const fileSuffix =
      dateFrom && dateTo
        ? `${dateFrom}_to_${dateTo}`
        : selectedYear
          ? selectedYear
          : "global";

    // ===============================
    // 2. EXPORT EXCEL
    // ===============================
    if (type === "excel") {
      const columns = isAdmin
        ? [
            { header: "Date", key: "date", width: 20 },
            { header: "Utilisateur", key: "user", width: 25 },
            { header: "Action", key: "action", width: 30 },
            { header: "Cible", key: "target", width: 25 },
            { header: "Détails", key: "details", width: 40 },
          ]
        : [
            { header: "Date", key: "date", width: 20 },
            { header: "Action", key: "action", width: 30 },
            { header: "Détails", key: "details", width: 50 },
          ];

      const rows = [
        // Ligne filtre (première ligne)
        {
          date: filterLabel,
          user: "",
          action: "",
          target: "",
          details: "",
        },
        ...sourceData.map((l) => ({
          date: format(new Date(l.date), "dd/MM/yyyy HH:mm"),
          user: l.user?.nom || "Système",
          action: l.action,
          target: l.target || "-",
          details: l.details || "-",
        })),
      ];

      exportToExcel(
        rows,
        columns,
        isAdmin
          ? `Historique_Global_${fileSuffix}`
          : `Mon_Historique_${fileSuffix}`,
      );
      return;
    }

    // ===============================
    // 3. EXPORT PDF
    // ===============================
    const headers = isAdmin
      ? ["Date", "Utilisateur", "Action", "Target", "Détails"]
      : ["Date", "Action", "Détails"];

    const rows = sourceData.map((l) =>
      isAdmin
        ? [
            format(new Date(l.date), "dd/MM/yyyy à HH:mm"),
            l.user?.nom || "Système",
            l.action || "-",
            l.target || "-",
            l.details || "-",
          ]
        : [format(new Date(l.date), "dd/MM HH:mm"), l.action, l.details || "-"],
    );

    let summaryInfo = {};

    if (isAdmin) {
      summaryInfo = {
        [timeKey]: timeValue, // <--- Hna fin kytbddel l-titre automatique
        "Total Logs": sourceData.length,
        "Refus / Retraits": sourceData.filter(
          (l) =>
            (l.action?.toUpperCase() || "").includes("REFUS") ||
            (l.action?.toUpperCase() || "").includes("RETIRÉ"),
        ).length,
        "Valid. / Suppr.": sourceData.filter(
          (l) =>
            (l.action || "").includes("Validation") ||
            (l.action || "").includes("Suppression"),
        ).length,
      };
    } else if (data?.stats) {
      summaryInfo = {
        [timeKey]: timeValue, // <--- Hna tani
        "Volume Horaire": `${data.stats.totalHours}h`,
        "Missions Terminées": data.stats.completedTasks,
      };
    }

    exportToPDF(
      isAdmin ? "Journal Global" : "Mon Journal",
      headers,
      rows,
      `History_Export_${fileSuffix}`,
      summaryInfo,
    );
  };

  if (loading)
    return (
      <div className="p-10 text-center animate-pulse text-indigo-600 font-bold">
        Chargement...
      </div>
    );

  const logsList = isAdmin ? data : data?.logs;

  // 🔥 STYLE LOGIQUE CORRIGÉ POUR "TERMINÉ" ET "SUPPRESSION"
  const getLogStyle = (action, details) => {
    const act = action.toLowerCase();
    const det = details?.toLowerCase() || "";

    if (act.includes("création"))
      return {
        color: "text-blue-600",
        bg: "bg-blue-50",
        icon: PlusCircle,
        border: "border-blue-100",
      };
    if (act.includes("validation"))
      return {
        color: "text-purple-600",
        bg: "bg-purple-50",
        icon: CheckCircle,
        border: "border-purple-100",
      };

    // 🗑️ SUPPRESSION
    if (act.includes("suppression"))
      return {
        color: "text-rose-600",
        bg: "bg-rose-50",
        icon: Trash2,
        border: "border-rose-100",
      };

    // ⛔ REFUS OU RETRÉ
    if (act.includes("retiré") || det.includes("refusé"))
      return {
        color: "text-red-600",
        bg: "bg-red-50",
        icon: UserX,
        border: "border-red-100",
      };

    // 🏆 TERMINÉ (Style Royal/Haut de gamme)
    if (det.includes("terminé") || act.includes("terminé"))
      return {
        color: "text-slate-800",
        bg: "bg-slate-100",
        icon: Star,
        border: "border-slate-300",
      };

    // ✅ ACCEPTÉ
    if (det.includes("accepté") || act.includes("accepté"))
      return {
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        icon: UserCheck,
        border: "border-emerald-100",
      };

    if (act.includes("auto"))
      return {
        color: "text-purple-600",
        bg: "bg-purple-50",
        icon: Clock,
        border: "border-purple-100",
      }; // Pour les réponses auto

    if (det.includes("mise à jour"))
      return {
        color: "text-amber-600",
        bg: "bg-amber-50",
        icon: RefreshCw,
        border: "border-amber-100",
      };

    return {
      color: "text-slate-600",
      bg: "bg-slate-50",
      icon: FileText,
      border: "border-slate-100",
    };
  };

  const filteredLogs = logsList?.filter((log) => {
    const search = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      log.action?.toLowerCase().includes(search) ||
      log.target?.toLowerCase().includes(search) ||
      log.user?.nom?.toLowerCase().includes(search);

    if (!isAdmin) return matchesSearch;
    if (filterType === "Tous") return matchesSearch;
    if (filterType === "Créations")
      return matchesSearch && log.action.includes("Création");
    if (filterType === "Réponses")
      return matchesSearch && log.action.includes("Réponse");

    // 🔥 SYSTÈME FILTRE : Zidna "Suppression"
    if (filterType === "Système")
      return (
        matchesSearch &&
        (log.action.includes("Retiré") ||
          log.action.includes("Validation") ||
          log.action.includes("Suppression") ||
          log.action.includes("Mise à jour"))
      );
    return matchesSearch;
  });

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => handleExport("excel")}
            className="flex items-center gap-2 px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold hover:bg-emerald-100 transition shadow-sm"
          >
            <FileSpreadsheet size={16} /> Excel
          </button>
          <button
            onClick={() => handleExport("pdf")}
            className="flex items-center gap-2 px-3 py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 transition shadow-sm"
          >
            <FileText size={16} /> PDF
          </button>
        </div>
        <div className="text-center md:text-right">
          <h1 className="text-2xl font-bold text-slate-800 flex items-center justify-center md:justify-end gap-2">
            <HistoryIcon className="text-indigo-600" />
            {isAdmin ? "Traçabilité Globale" : "Mon Historique"}
          </h1>
        </div>
        <div className="flex gap-2">
          {isAdmin && (
            <button
              onClick={handleClear}
              className="flex items-center gap-2 px-3 py-2 bg-red-50 text-red-600 border border-red-100 rounded-xl text-xs font-bold hover:bg-red-100 transition"
            >
              <Trash2 size={16} /> Vider l'historique
            </button>
          )}
        </div>
      </div>
      {/* BARRE DE FILTRE DATE (ZID HADI FOQ LISTE) */}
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

      {/* STATS (AUDITEUR) */}
      {!isAdmin && data?.stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel p-6 rounded-2xl flex items-center gap-4 border border-blue-100 bg-gradient-to-br from-white to-blue-50">
            <div className="p-3 bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-200">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                Volume Horaire
              </p>
              <h3 className="text-3xl font-black text-slate-800">
                {data.stats.totalHours}
                <span className="text-lg text-slate-400 font-medium">h</span>
              </h3>
            </div>
          </div>
          <div className="glass-panel p-6 rounded-2xl flex items-center gap-4 border border-emerald-100 bg-gradient-to-br from-white to-emerald-50">
            <div className="p-3 bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-200">
              <CheckCircle size={24} />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                Missions Terminées
              </p>
              <h3 className="text-3xl font-black text-slate-800">
                {data.stats.completedTasks}
              </h3>
            </div>
          </div>
        </div>
      )}

      {/* STATS ADMIN */}
      {isAdmin && data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Logs"
            value={data.length}
            color="border-indigo-500"
          />
          <StatCard
            title="Refus / Retraits"
            value={
              data.filter(
                (l) =>
                  l.action.toUpperCase().includes("REFUS") ||
                  l.action.toUpperCase().includes("RETIRÉ"),
              ).length
            }
            color="border-red-500"
          />
          <StatCard
            title="Validations / Suppression"
            value={
              data.filter(
                (l) =>
                  l.action.includes("Validation") ||
                  l.action.includes("Suppression"),
              ).length
            }
            color="border-blue-500"
          />
        </div>
      )}

      {/* TOOLBAR */}
      <div className="flex flex-col md:flex-row gap-4 bg-white p-2 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Rechercher dans les logs..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border-none outline-none focus:ring-2 focus:ring-indigo-100 transition text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        {isAdmin && (
          <div className="flex gap-1 overflow-x-auto">
            {["Tous", "Créations", "Réponses", "Système"].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  filterType === type
                    ? "bg-indigo-600 text-white shadow-md"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TABLEAU CENTRALISÉ */}
      <div className="glass-panel rounded-3xl overflow-hidden border border-slate-200 bg-white shadow-xl">
        <div className="grid grid-cols-12 bg-slate-50/80 p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b text-center">
          <div className="col-span-2">Date & Heure</div>
          <div className="col-span-3">Utilisateur</div>
          <div className="col-span-6">Détails de l'action</div>
          <div className="col-span-1"></div>
        </div>

        <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto custom-scrollbar">
          {filteredLogs?.length > 0 ? (
            filteredLogs.map((log) => {
              const style = getLogStyle(log.action, log.details);
              const Icon = style.icon;
              return (
                <div
                  key={log._id}
                  className="grid grid-cols-12 p-4 text-sm hover:bg-slate-50 transition-colors items-center text-center relative group"
                >
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-1 bg-transparent group-hover:bg-indigo-500 transition-colors`}
                  ></div>

                  {/* Date */}
                  <div className="col-span-2 flex flex-col items-center justify-center border-r border-slate-50">
                    <span className="font-bold text-slate-700">
                      {format(new Date(log.date), "dd MMM yyyy")}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {format(new Date(log.date), "HH:mm")}
                    </span>
                  </div>

                  {/* Utilisateur */}
                  <div className="col-span-3 flex justify-center border-r border-slate-50 px-2">
                    <div className="flex flex-col items-center max-w-full">
                      <div
                        className={`w-8 h-8 rounded-full ${style.bg} ${style.color} flex items-center justify-center mb-1 font-bold text-xs shadow-sm border ${style.border}`}
                      >
                        {log.user?.nom ? (
                          log.user.nom.charAt(0).toUpperCase()
                        ) : (
                          <Icon size={14} />
                        )}
                      </div>
                      <p className="font-bold text-slate-800 text-[11px] truncate w-full">
                        {log.user?.nom || "Système"}
                      </p>
                      <p className="text-[9px] text-slate-400 uppercase tracking-tighter">
                        {log.user?.role || "Auto"}
                      </p>
                    </div>
                  </div>

                  {/* Action & Détails */}
                  <div className="col-span-6 px-4 flex flex-col items-center justify-center">
                    <div
                      className={`flex items-center gap-2 px-3 py-1 rounded-full border mb-1 ${style.bg} ${style.color} ${style.border}`}
                    >
                      <Icon size={12} />
                      <span className="text-[10px] font-black uppercase tracking-wide">
                        {log.action}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-bold line-clamp-1">
                      {log.target}
                    </p>
                    {log.details && (
                      <p className="text-[9px] text-slate-400 italic truncate italic">
                        {log.details}
                      </p>
                    )}
                  </div>

                  {/* Delete Button */}
                  <div className="col-span-1 flex justify-center">
                    <button
                      onClick={() => handleDelete(log._id)}
                      className="p-2 text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-20 text-center text-slate-300 flex flex-col items-center">
              <HistoryIcon size={48} className="mb-4 opacity-10" />
              <p className="font-medium">Aucun historique disponible</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, color }) => (
  <div
    className={`glass-panel p-6 rounded-3xl border-l-4 ${color} shadow-sm hover:shadow-md transition-all bg-white`}
  >
    <p className="text-[10px] text-slate-500 font-black tracking-widest mb-1 uppercase">
      {title}
    </p>
    <h3 className="text-3xl font-black text-slate-800">{value}</h3>
  </div>
);

export default HistoryPage;
