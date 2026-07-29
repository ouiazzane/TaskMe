import { useState, useEffect, useContext, useRef } from "react";
import AuthContext from "../../context/AuthContext";
import SocketContext from "../../context/SocketContext";
import notificationService from "../../services/notification.service";
import YearContext from "../../context/YearContext";
import AppContext from "../../context/AppContext";
import {
  Bell,
  Search,
  Calendar,
  Check,
  MessageSquare,
  Sun,
  Moon,
  Menu,
} from "lucide-react";
// eslint-disable-next-line
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import toast from "react-hot-toast"; // ✅ Import Toast Darouri
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";

const Navbar = () => {
  const { user } = useContext(AuthContext);
  const socket = useContext(SocketContext);
  const { theme, toggleTheme } = useContext(AppContext);
  const { selectedYear, setSelectedYear } = useContext(YearContext);

  // 1. STATE POUR LA RECHERCHE
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("q") || ""
  );
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  // Générer les années (ex: 2024, 2025, 2026, 2027)
  const currentYear = new Date().getFullYear();
  const startYear = currentYear;
  const numberOfYears = 50;

  const years = Array.from({ length: numberOfYears }, (_, i) => startYear + i);

  // Sync Input avec URL (Si on change de page ou si l'URL change)
  useEffect(() => {
    const query = searchParams.get("q") || "";
    // Ila knna f tasks w l-input machi howa URL, n-qadduh
    if (location.pathname === "/tasks" && searchTerm !== query) {
      setSearchTerm(query);
    }
    // Ila khrejna mn tasks, n-khwiw l-input
    else if (location.pathname !== "/tasks" && searchTerm !== "") {
      setSearchTerm("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, searchParams]); // Enlevé 'searchTerm' des dépendances pour éviter la boucle

  // 🔥 FONCTION DE RECHERCHE INSTANTANÉE
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value); // Update Input Visual

    // Update URL (Le useEffect ne se déclenchera pas car searchTerm == query)
    if (location.pathname === "/tasks") {
      navigate(`/tasks?q=${encodeURIComponent(value)}`, { replace: true });
    }
  };

  // Gestion "Entrée" (Si on est sur Dashboard et qu'on veut aller vers Tasks)
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && location.pathname !== "/tasks") {
      navigate(`/tasks?q=${encodeURIComponent(searchTerm)}`);
    }
  };

  // 1. Charger notifs
  useEffect(() => {
    const fetchNotifs = async () => {
      try {
        const data = await notificationService.getMyNotifications();
        setNotifications(data);
        setUnreadCount(data.filter((n) => !n.isRead).length);
      } catch (err) {
        console.error(err);
      }
    };
    fetchNotifs();
  }, []);

  // 2. SOCKET EVENTS (Hna fin kyn l-mouchkil)
  useEffect(() => {
    if (!socket) return;

    // A. Notification Système (Bhal: Tâche affectée)
    socket.on("new_notification", (notif) => {
      // ⚠️ FIX TOAST: Affiche SEULEMENT si c'est pour MOI
      if (notif.recipient === user._id) {
        toast(notif.message, { icon: "🔔" });
        setNotifications((prev) => [notif, ...prev]);
        setUnreadCount((prev) => prev + 1);
      }
    });
    socket.on("task_created", () => {
      // Affiche seulement aux Auditeurs
      if (user.role === "Auditeur") {
        toast("Nouvelle mission disponible", { icon: "📬" });
      }
    });
    // B. 🔥 NOTIFICATION CHAT (M-RIGLA) 🔥
    socket.on("chat_notification", (data) => {
      console.log("🔔 Data Reçue:", data); // Chuf Console wach katban
      console.log("🔔 NOTIFICATION CHAT REÇUE:", data);

      // 1. Jbed l-variables HNA (9bel toast)
      // N-sta3mlo "||" bach ila kant data khawya ndiru valeur par défaut
      const senderName = data?.senderName || "Utilisateur";
      const content = data?.content || "Nouveau message";
      const taskTitle = data?.taskTitle || "Mission";

      // 2. Affiche Toast
      toast.custom(
        (t) => (
          <div
            onClick={() => {
              toast.dismiss(t.id);
              // Ila kan taskId, sir l tâche. Sinon sir l chat général.
              if (data.taskId) navigate(`/tasks/${data.taskId}`);
              else navigate("/chat");
            }}
            className={`${
              t.visible ? "animate-enter" : "animate-leave"
            } max-w-md w-full bg-white shadow-xl rounded-2xl pointer-events-auto flex ring-1 ring-black ring-opacity-5 overflow-hidden border border-indigo-100`}
          >
            <div className="flex-1 w-0 p-4">
              <div className="flex items-start">
                {/* Avatar */}
                <div className="flex-shrink-0 pt-0.5">
                  <div className="h-10 w-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold">
                    {senderName.charAt(0)}
                  </div>
                </div>
                {/* Texte */}
                <div className="ml-3 flex-1">
                  <p className="text-sm font-bold text-gray-900">
                    {senderName}
                  </p>
                  <p className="mt-1 text-sm text-gray-500 line-clamp-2">
                    {content}
                  </p>
                  <p className="mt-2 text-[10px] uppercase font-bold text-indigo-500 bg-indigo-50 inline-block px-2 py-0.5 rounded">
                    {taskTitle}
                  </p>
                </div>
              </div>
            </div>
            {/* Bouton Fermer */}
            <div className="flex border-l border-gray-100">
              <button
                onClick={() => toast.dismiss(t.id)}
                className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none hover:bg-indigo-50"
              >
                Fermer
              </button>
            </div>
          </div>
        ),
        { duration: 5000 }
      );
      const audio = new Audio(
        "https://assets.mixkit.co/active_storage/sfx/2864/2864-preview.mp3"
      );
      audio.play().catch((e) => console.log(e));
    });

    return () => {
      socket.off("new_notification");
      socket.off("chat_notification");
    };
  }, [socket]);

  // 3. Marquer comme lu
  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  // Fermer dropdown si on clique ailleurs
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const today = new Date().toLocaleDateString("fr-MA", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <header className="flex justify-between items-center mb-8 relative z-40">
      {/* Gauche */}
      <div>
        <h2 className="text-2xl font-bold text-slate-800">
          Bonjour, {user?.nom?.split(" ")[0]} 👋
        </h2>
        <div className="flex items-center gap-2 text-slate-500 text-sm mt-1">
          <Calendar size={14} />
          <span className="capitalize">{today}</span>
        </div>
      </div>

      {/* 🔥 SÉLECTEUR D'ANNÉE "HAUT GAMME" 🔥 */}
      <div className="flex items-center gap-3 mt-2">
        <div className="flex items-center gap-2 text-slate-500 text-sm bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
          <Calendar size={14} className="text-indigo-500" />

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="bg-transparent font-bold text-slate-700 outline-none cursor-pointer hover:text-indigo-600 transition"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Droite */}
      <div className="flex items-center gap-6">
        {/* 🔥 BARRE DE RECHERCHE INSTANTANÉE 🔥 */}
        <div className="hidden md:flex items-center bg-white px-4 py-2.5 rounded-full border border-slate-200 shadow-sm focus-within:ring-2 focus-within:ring-indigo-100 transition-all w-64">
          <Search size={18} className="text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher une mission..."
            className="bg-transparent border-none outline-none text-sm ml-2 w-full text-slate-600 placeholder-slate-400"
            value={searchTerm}
            onChange={handleSearchChange} // <--- C'est ici que ça se passe
            onKeyDown={handleKeyDown} // <--- Pour les autres pages
          />
        </div>
        {/* 🔥 BOUTON DARK MODE 🔥 */}
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm text-slate-600 dark:text-yellow-400 hover:bg-slate-50 transition"
        >
          {theme === "light" ? (
            <Moon size={20} className="text-slate-600" />
          ) : (
            <Sun size={20} />
          )}
        </button>

        {/* --- NOTIFICATIONS --- */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="relative p-2.5 bg-white rounded-full text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition shadow-sm border border-slate-100"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
            )}
          </button>

          {/* DROPDOWN MENU */}
          <AnimatePresence>
            {showNotifs && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
              >
                <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                  <h3 className="font-bold text-slate-700">Notifications</h3>
                  <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">
                    {unreadCount} nouvelles
                  </span>
                </div>

                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="p-6 text-center text-sm text-slate-400">
                      Aucune notification.
                    </p>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif._id}
                        className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition flex gap-3 ${
                          notif.isRead ? "opacity-60" : "bg-blue-50/30"
                        }`}
                      >
                        <div className="mt-1">
                          {notif.type === "Warning" ? (
                            <div className="w-2 h-2 rounded-full bg-red-500"></div>
                          ) : (
                            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-slate-800 leading-snug">
                            {notif.message}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            {format(new Date(notif.createdAt), "dd MMM, HH:mm")}
                          </p>
                        </div>
                        {!notif.isRead && (
                          <button
                            onClick={() => handleMarkRead(notif._id)}
                            className="text-slate-300 hover:text-indigo-600 self-center"
                          >
                            <Check size={16} />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
