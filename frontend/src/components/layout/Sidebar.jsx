import { useContext, useState } from "react";
import { NavLink } from "react-router-dom";
import AuthContext from "../../context/AuthContext";
import ProfileModal from "../forms/ProfileModal";
import AppContext from "../../context/AppContext";
import {
  LayoutDashboard,
  Users,
  FileText,
  MessageSquare,
  Car,
  History,
  LogOut,
  ShieldCheck,
  Settings,
  ChevronLeft,
  Menu,
} from "lucide-react";

const Sidebar = () => {
  const { user, logout } = useContext(AuthContext);
  const { sidebarOpen, toggleSidebar } = useContext(AppContext);
  const [showProfile, setShowProfile] = useState(false);

  const links = [
    {
      path: "/dashboard",
      label: "Tableau de bord",
      icon: LayoutDashboard,
      roles: ["SuperAdmin", "Coordinateur", "Auditeur"],
    },
    {
      path: "/tasks",
      label: "Missions & Tâches",
      icon: FileText,
      roles: ["SuperAdmin", "Coordinateur", "Auditeur"],
    },
    {
      path: "/users",
      label: "Équipe (Utilisateurs)",
      icon: Users,
      roles: ["SuperAdmin"],
    },
    {
      path: "/vehicles",
      label: "Parc Automobile",
      icon: Car,
      roles: ["SuperAdmin", "Coordinateur"],
    },
    {
      path: "/chat",
      label: "Espace Communauté",
      icon: MessageSquare,
      roles: ["SuperAdmin", "Coordinateur", "Auditeur"],
    },
    {
      path: "/history",
      label: "Historique & Logs",
      icon: History,
      roles: ["SuperAdmin", "Coordinateur", "Auditeur"],
    },
    {
      path: "/settings",
      label: "Paramètres",
      icon: Settings,
      roles: ["SuperAdmin"],
    },
  ];

  const myLinks = links.filter((link) => link.roles.includes(user?.role));

  return (
    <aside
      className={`
        h-screen glass-panel border-r border-white/40 dark:border-slate-700 fixed left-0 top-0 z-50
        transition-all duration-300 ease-in-out flex flex-col
        ${sidebarOpen ? "w-72" : "w-20"} 
      `}
    >
      {/* 1. HEADER */}
      <div
        className={`p-4 flex items-center justify-between shrink-0 ${!sidebarOpen && "flex-col gap-4"}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-purple-500 rounded-xl flex items-center justify-center text-white shadow-lg shrink-0">
            <ShieldCheck size={24} />
          </div>
          {sidebarOpen && (
            <div className="transition-opacity duration-200">
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600 dark:from-white dark:to-slate-300">
                TaskMe
              </h1>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest font-semibold">
                Enterprise
              </span>
            </div>
          )}
        </div>
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700 transition"
        >
          {sidebarOpen ? <ChevronLeft size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* 2. MENU (Navigation) - 🔥 HNA TTGHYIR 🔥 */}
      {/* 
          - flex-1: باش ياخد الطول كامل
          - justify-evenly: باش يفرق العناصر بالتساوي فداك الطول كامل (مايبقاوش لاصقين الفوق)
          - حيدنا space-y-2: باش نخليو justify هي اللي تحكم
      */}
      <div className="flex-1 flex flex-col overflow-y-auto px-3 py-4 justify-evenly">
        {myLinks.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group relative
              ${isActive ? "bg-indigo-600 text-white shadow-md scale-105" : "text-slate-500 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-700/50 hover:text-indigo-600"}
              ${!sidebarOpen && "justify-center"}
            `}
          >
            <link.icon size={22} className="shrink-0" />
            {sidebarOpen && (
              <span className="font-medium text-sm whitespace-nowrap">
                {link.label}
              </span>
            )}
          </NavLink>
        ))}
      </div>

      {/* 3. FOOTER */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-700 shrink-0 bg-white/30 dark:bg-slate-900/30 backdrop-blur-sm">
        <div
          onClick={() => setShowProfile(true)}
          className={`bg-white/50 dark:bg-slate-800/50 rounded-xl p-3 flex items-center gap-3 mb-2 cursor-pointer hover:bg-white dark:hover:bg-slate-800 transition-all group ${!sidebarOpen && "justify-center"}`}
        >
          <div className="w-9 h-9 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-600 dark:text-indigo-300 font-bold shrink-0">
            {user?.nom?.charAt(0)}
          </div>
          {sidebarOpen && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-800 dark:text-white truncate">
                {user?.nom}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Modifier profil
              </p>
            </div>
          )}
        </div>

        <button
          onClick={logout}
          className={`w-full flex items-center gap-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 py-2 rounded-xl transition-colors justify-center ${!sidebarOpen && "justify-center"}`}
        >
          <LogOut size={20} />
          {sidebarOpen && (
            <span className="font-medium text-sm">Déconnexion</span>
          )}
        </button>
      </div>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </aside>
  );
};
export default Sidebar;
