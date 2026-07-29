import { useEffect, useState, useContext } from "react";
import statsService from "../../services/stats.service";
import AuthContext from "../../context/AuthContext"; // <--- IMPORT CONTEXT
import { exportToExcel } from "../../utils/exportToExcel";
import { exportToPDF } from "../../utils/exportToPDF";
import YearContext from "../../context/YearContext";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import toast from "react-hot-toast";
import {
  Activity,
  Clock,
  DollarSign,
  Scale,
  Users,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { motion } from "framer-motion";

const Dashboard = () => {
  const { user } = useContext(AuthContext); // <--- JIB USER
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { selectedYear } = useContext(YearContext); // <--- Jib l-3am

  // Check Role
  const isAuditeur = user?.role === "Auditeur";

  // --- 🔥 GESTION EXPORT (ADMIN & AUDITEUR) 🔥 ---
  const handleExport = (type) => {
    // CAS 1 : AUDITEUR (Rapport Simple)
    if (isAuditeur) {
      const dataSimple = [
        {
          Métrique: "Volume Horaire Global",
          Valeur: `${stats.totalGlobalHours}h`,
        },
        { Métrique: "Total Missions Système", Valeur: stats.totalTasks },
      ];

      if (type === "excel") {
        const cols = [
          { header: "Métrique", key: "Métrique", width: 30 },
          { header: "Valeur", key: "Valeur", width: 20 },
        ];
        exportToExcel(dataSimple, cols, "Mon_Tableau_Bord");
      } else {
        const headers = ["Indicateur", "Valeur"];
        const rows = dataSimple.map((d) => [d.Métrique, d.Valeur]);
        exportToPDF("Résumé Activité", headers, rows, "Dashboard_Auditeur", {
          Utilisateur: user.nom,
        });
      }
      toast.success("Rapport téléchargé");
      return;
    }

    // CAS 2 : ADMIN (Rapport Complet - Équité)
    const dataExport = stats.equityStats.map((s) => ({
      auditeur: s.nom,
      total: s.totalMissions,
      payees: s.missionsPayees,
      heures: s.totalHours,
      ratio: `${(s.equityRatio * 100).toFixed(0)}%`,
    }));

    if (type === "excel") {
      const cols = [
        { header: "Auditeur", key: "auditeur", width: 25 },
        { header: "Total Missions", key: "total", width: 15 },
        { header: "Missions Payées", key: "payees", width: 15 },
        { header: "Volume Horaire", key: "heures", width: 15 },
        { header: "Ratio Equité", key: "ratio", width: 15 },
      ];
      exportToExcel(dataExport, cols, "Dashboard_Equity");
    } else {
      const headers = [
        "Auditeur",
        "Total Missions",
        "Missions Payées",
        "Heures Totales",
        "Ratio",
      ];
      const rows = dataExport.map((d) => [
        d.auditeur,
        d.total,
        d.payees,
        d.heures,
        d.ratio,
      ]);

      const summary = {
        "Total Heures": stats.totalGlobalHours,
        Missions: stats.totalTasks,
      };
      exportToPDF(
        "Rapport d'Équité & Performance",
        headers,
        rows,
        "Dashboard_Admin",
        summary
      );
    }
    toast.success("Rapport complet généré");
  };

  // 🔥 FIX USEEFFECT (SANS ERREUR)
  useEffect(() => {
    let isMounted = true; // Pour éviter les fuites de mémoire

    const fetchData = async () => {
      setLoading(true); // On met loading ici
      try {
        console.log("📅 Fetching stats pour année:", selectedYear);
        const data = await statsService.getDashboardStats(selectedYear); // <--- Envoi de l'année

        if (isMounted) {
          setStats(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [selectedYear]); // <--- Se déclenche quand l'année change

  if (loading)
    return (
      <div className="p-20 text-center animate-pulse text-indigo-600 font-bold">
        Analyse des données en cours...
      </div>
    );

  // Data Preparation
  const remData = stats.remunerationStats.map((r) => ({
    name: r._id ? "Rémunérées" : "Bénévole",
    value: r.count,
  }));

  const COLORS = ["#6366f1", "#cbd5e1"];

  return (
    <div className="space-y-10 pb-12 animate-fade-in">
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
      {/* 1. TOP CARDS (Volume Horaire & Global - Visible pour TOUS) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Volume Horaire Global"
          value={`${stats.totalGlobalHours}h`}
          icon={Clock}
          color="from-indigo-500 to-indigo-600"
        />
        <StatCard
          title="Total des Missions"
          value={stats.totalTasks}
          icon={Activity}
          color="from-slate-700 to-slate-800"
        />

        {/* Card Rémunération : Cachée pour Auditeur */}
        {!isAuditeur && (
          <StatCard
            title="Missions Payées"
            value={remData.find((d) => d.name === "Rémunérées")?.value || 0}
            icon={DollarSign}
            color="from-emerald-500 to-emerald-600"
          />
        )}
      </div>

      {/* ⚠️ SECTION CONFIDENTIELLE (CACHÉE POUR AUDITEUR) ⚠️ */}
      {!isAuditeur ? (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            {/* 2. RÉPARTITION ET ÉQUITÉ */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel p-8 rounded-[2rem] shadow-xl border border-white/60"
            >
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                  <Scale size={20} />
                </div>
                <h3 className="text-xl font-bold text-slate-800">
                  Indicateur d'Équité par Auditeur
                </h3>
              </div>

              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.equityStats}
                    margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#f1f5f9"
                    />
                    <XAxis
                      dataKey="nom"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 12 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 12 }}
                    />
                    <Tooltip cursor={{ fill: "#f1f5f9" }} />
                    <Legend iconType="circle" />
                    <Bar
                      name="Total Missions"
                      dataKey="totalMissions"
                      fill="#e2e8f0"
                      radius={[6, 6, 0, 0]}
                      barSize={30}
                    />
                    <Bar
                      name="Missions Rémunérées"
                      dataKey="missionsPayees"
                      fill="#6366f1"
                      radius={[6, 6, 0, 0]}
                      barSize={30}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* 3. RÉPARTITION FINANCIÈRE */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-panel p-8 rounded-[2rem] shadow-xl border border-white/60"
            >
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                  <DollarSign size={20} />
                </div>
                <h3 className="text-xl font-bold text-slate-800">
                  Missions Rémunérées vs Bénévoles
                </h3>
              </div>

              <div className="h-80 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={remData}
                      innerRadius={80}
                      outerRadius={110}
                      paddingAngle={8}
                      dataKey="value"
                    >
                      {remData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>

          {/* 4. RÉPARTITION DES HEURES */}
          <div className="glass-panel p-8 rounded-[2rem] border border-white/60 shadow-xl overflow-hidden">
            <h3 className="text-xl font-bold text-slate-800 mb-6">
              Détails de la Charge de Travail
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-slate-400 text-xs uppercase tracking-widest border-b border-slate-100">
                    <th className="pb-4 font-bold">Auditeur</th>
                    <th className="pb-4 font-bold text-center">
                      Heures Totales
                    </th>
                    <th className="pb-4 font-bold text-center">
                      Equité (Ratio)
                    </th>
                    <th className="pb-4 text-right font-bold">Charge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {stats.equityStats.map((row, i) => (
                    <tr
                      key={i}
                      className="group hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="py-4 font-bold text-slate-700">
                        {row.nom}
                      </td>
                      <td className="py-4 text-center font-mono text-indigo-600 font-bold">
                        {row.totalHours}h
                      </td>
                      <td className="py-4 text-center">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-black ${
                            row.equityRatio > 0.5
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {row.equityRatio * 100}% Payé
                        </span>
                      </td>
                      <td className="py-4">
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-indigo-500 h-full rounded-full"
                            style={{
                              width: `${
                                (row.totalMissions / stats.totalTasks) * 100
                              }%`,
                            }}
                          ></div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        // MESSAGE DE BIENVENUE POUR AUDITEUR (À LA PLACE DES STATS)
        <div className="p-12 text-center glass-panel rounded-[2rem] border-dashed border-2 border-indigo-200 bg-indigo-50/50">
          <h3 className="text-2xl font-bold text-indigo-800 mb-2">
            Bienvenue sur votre Espace Auditeur
          </h3>
          <p className="text-slate-600">
            Consultez vos missions dans l'onglet <b>"Missions & Tâches"</b> ou
            suivez votre activité dans <b>"Historique"</b>.
          </p>
        </div>
      )}
    </div>
  );
};

// --- Stat Card Component ---
const StatCard = ({ title, value, icon: Icon, color }) => (
  <div className="glass-panel p-8 flex items-center gap-6 group hover:border-indigo-500/50 transition-all">
    <div
      className={`p-4 rounded-2xl bg-gradient-to-br ${color} text-white shadow-lg shadow-indigo-500/20 group-hover:scale-110 transition-transform`}
    >
      <Icon size={28} />
    </div>
    <div>
      <p className="text-pro text-xs font-bold uppercase tracking-widest mb-1">
        {title}
      </p>
      <h4 className="text-3xl font-black heading-pro">{value}</h4>
    </div>
  </div>
);

export default Dashboard;
