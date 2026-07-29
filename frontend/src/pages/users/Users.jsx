import { useState, useEffect, useContext } from "react";
import userService from "../../services/user.service";
import api from "../../services/api";
import AuthContext from "../../context/AuthContext";
import SocketContext from "../../context/SocketContext";
import UserForm from "../../components/forms/UserForm";
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  CheckCircle,
  XCircle,
  Power,
  Shield,
  Award,
  Filter,
  Briefcase,
  Wifi,
  X,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import { SPECIALITES, GRADES, ROLE } from "../../utils/constants"; // <--- Import Constants
import { exportToExcel } from "../../utils/exportToExcel";
import { exportToPDF } from "../../utils/exportToPDF";

const Users = () => {
  const { user: currentUser } = useContext(AuthContext);
  const socket = useContext(SocketContext);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false); // <--- POUR LE BOUTON SAVE (NOUVEAU)
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  // --- ÉTATS POUR LES FILTRES ---
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("Tous");
  const [gradeFilter, setGradeFilter] = useState("Tous");
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [onlineOnly, setOnlineOnly] = useState(false);

  // 🔥 NOUVEAU : Filtre Spécialité "Intelligent"
  const [specFilter, setSpecFilter] = useState("Tous");
  const [isCustomSpecFilter, setIsCustomSpecFilter] = useState(false); // Bascule Select/Input

  const [onlineUsers, setOnlineUsers] = useState([]);

  const handleExport = (type) => {
    // 1. Préparer Data avec la bonne logique de statut
    const dataToExport = filteredUsers.map((u) => {
      // Sta3mel filteredUsers machi users bach t-exporti dakchi li katchouf

      // 🔥 CORRECTION LOGIQUE STATUT 🔥
      let etat = "Actif"; // Par défaut

      if (!u.isActive) {
        etat = "Inactif"; // Rouge
      } else if (u.mustChangePassword) {
        etat = "En Attente"; // Orange
      }

      return {
        nom: u.nom,
        email: u.email,
        Téléphone: u.Téléphone,
        role: u.role,
        grade: u.grade || "-",
        specialite: u.specialite || "-",
        diplomes: u.diplomes ? u.diplomes.join(", ") : "-",
        statut: etat, // <--- Hna l-fix
      };
    });

    if (type === "excel") {
      const columns = [
        { header: "Nom Complet", key: "nom", width: 25 },
        { header: "Email", key: "email", width: 30 },
        { header: "Téléphone", key: "tele", width: 30 },
        { header: "Rôle", key: "role", width: 15 },
        { header: "Grade", key: "grade", width: 10 },
        { header: "Spécialité", key: "specialite", width: 25 },
        { header: "Diplômes", key: "diplomes", width: 40 },
        { header: "Statut", key: "statut", width: 15 },
      ];
      exportToExcel(dataToExport, columns, "Utilisateurs");
      toast.success("Excel généré avec succès !");
    } else {
      const headers = [
        "Nom",
        "Email",
        "Téléphone",
        "Rôle",
        "Grade",
        "Spécialité",
        "Statut",
      ];
      const rows = dataToExport.map((u) => [
        u.nom,
        u.email,
        u.Téléphone,
        u.role,
        u.grade,
        u.specialite,
        u.statut,
      ]);

      exportToPDF("Liste des Utilisateurs", headers, rows, "Utilisateurs");
      toast.success("PDF généré avec succès !");
    }
  };

  // Fetch Users
  const fetchUsers = async () => {
    try {
      const data = await userService.getAllUsers();
      setUsers(data);
    } catch {
      toast.error("Erreur");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    api
      .get("/users/online")
      .then((res) => setOnlineUsers(res.data))
      .catch(() => {});
  }, []);

  // Socket Listeners
  useEffect(() => {
    if (!socket) return;

    const handleUserUpdate = (updatedUser) => {
      setUsers((prev) =>
        prev.map((u) => (u._id === updatedUser._id ? updatedUser : u))
      );
    };
    const handleUserDelete = (deletedId) => {
      setUsers((prev) => prev.filter((u) => u._id !== deletedId));
    };
    const handleStatusChange = ({ userId, status }) => {
      setOnlineUsers((prev) =>
        status === "online"
          ? [...prev, userId]
          : prev.filter((id) => id !== userId)
      );
    };

    socket.on("user_updated", handleUserUpdate);
    socket.on("user_deleted", handleUserDelete);
    socket.on("user_status_change", handleStatusChange);

    return () => {
      socket.off("user_updated", handleUserUpdate);
      socket.off("user_deleted", handleUserDelete);
      socket.off("user_status_change", handleStatusChange);
    };
  }, [socket]);

  // Actions
  const handleSave = async (userData) => {
    try {
      setSubmitting(true);
      if (editingUser) {
        await userService.updateUser(editingUser._id, userData);
        if (
          userData.role !== editingUser.role &&
          currentUser.role === "SuperAdmin"
        ) {
          await userService.updateUserRole(editingUser._id, userData.role);
        }
        toast.success("Modifié avec succès");
      } else {
        const res = await userService.createUser(userData);
        if (res.warning) toast.error(res.warning);
        else toast.success("Utilisateur créé !");
      }
      setShowModal(false);
      fetchUsers();
    } catch {
      toast.error("Erreur");
    } finally {
      setSubmitting(false); // <--- Désactive Loader
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ?")) return;
    try {
      await userService.deleteUser(id);
      toast.success("Supprimé");
    } catch {
      toast.error("Erreur");
    }
  };

  const handleToggleStatus = async (targetUser) => {
    if (targetUser._id === currentUser._id)
      return toast.error("Impossible de se désactiver");
    try {
      await userService.updateUser(targetUser._id, {
        isActive: !targetUser.isActive,
      });
      toast.success("Statut changé");
    } catch {
      toast.error("Erreur");
    }
  };

  // 🔥 LOGIC HANDLER POUR LE FILTRE SPÉCIALITÉ 🔥
  const handleSpecChange = (e) => {
    const val = e.target.value;
    if (val === "Autre") {
      setIsCustomSpecFilter(true);
      setSpecFilter(""); // On vide pour laisser écrire
    } else {
      setSpecFilter(val);
    }
  };

  // 🔥 FILTRAGE ULTIME 🔥
  const filteredUsers = users.filter((u) => {
    const searchMatch =
      u.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const roleMatch = roleFilter === "Tous" ? true : u.role === roleFilter;
    const gradeMatch = gradeFilter === "Tous" ? true : u.grade === gradeFilter;

    // Filtre Spécialité (Supporte le texte partiel)
    const specMatch =
      specFilter === "Tous" || specFilter === ""
        ? true
        : u.specialite &&
          u.specialite.toLowerCase().includes(specFilter.toLowerCase());

    let statusMatch = true;
    if (statusFilter === "Actif")
      statusMatch = u.isActive && !u.mustChangePassword;
    if (statusFilter === "En Attente")
      statusMatch = u.isActive && u.mustChangePassword;
    if (statusFilter === "Inactif") statusMatch = !u.isActive;

    const onlineMatch = onlineOnly ? onlineUsers.includes(u._id) : true;

    return (
      searchMatch &&
      roleMatch &&
      gradeMatch &&
      specMatch &&
      statusMatch &&
      onlineMatch
    );
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* HEADER */}
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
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
            <h1 className="text-2xl font-bold text-slate-800">
              Équipe & Utilisateurs
            </h1>
            <p className="text-slate-500 text-sm">
              Gérez les accès et les profils ({filteredUsers.length} affichés).
            </p>
          </div>

          {currentUser?.role !== "Auditeur" && (
            <button
              onClick={() => {
                setEditingUser(null);
                setShowModal(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl shadow-lg shadow-indigo-200 flex items-center gap-2 transition ml-auto xl:ml-0"
            >
              <Plus size={20} />{" "}
              <span className="hidden sm:inline">Nouveau</span>
            </button>
          )}
        </div>

        {/* BARRE DE FILTRES AVANCÉE */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap gap-3 items-center">
          {/* Search */}
          <div className="relative flex-1 min-w-[150px]">
            <Search
              className="absolute left-3 top-2.5 text-gray-400"
              size={18}
            />
            <input
              type="text"
              className="pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-100 w-full outline-none text-sm"
              placeholder="Rechercher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Role */}
          <div className="relative">
            <Shield
              className="absolute left-3 top-2.5 text-gray-400"
              size={16}
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="pl-10 pr-8 py-2 rounded-xl border border-gray-200 bg-white text-sm text-slate-600 focus:ring-2 focus:ring-indigo-100 cursor-pointer appearance-none"
            >
              <option value="Tous">Tous les rôles</option>
              {ROLE.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            <Filter
              size={14}
              className="absolute right-3 top-3 text-gray-400 pointer-events-none"
            />
          </div>

          {/* Grade */}
          <div className="relative">
            <Award
              className="absolute left-3 top-2.5 text-gray-400"
              size={16}
            />
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="pl-10 pr-8 py-2 rounded-xl border border-gray-200 bg-white text-sm text-slate-600 focus:ring-2 focus:ring-indigo-100 cursor-pointer appearance-none"
            >
              <option value="Tous">Tous les grades</option>
              {GRADES.map((grade, index) => (
                <option key={index} value={grade}>
                  {grade}
                </option>
              ))}
            </select>
            <Filter
              size={14}
              className="absolute right-3 top-3 text-gray-400 pointer-events-none"
            />
          </div>

          {/* 🔥 FILTRE SPÉCIALITÉ (DYNAMIQUE) 🔥 */}
          <div className="relative min-w-[180px]">
            <Briefcase
              className="absolute left-3 top-2.5 text-gray-400"
              size={16}
            />

            {isCustomSpecFilter ? (
              // INPUT MANUEL (AVEC CROIX POUR FERMER)
              <div className="relative">
                <input
                  type="text"
                  value={specFilter}
                  onChange={(e) => setSpecFilter(e.target.value)}
                  placeholder="Spécialité..."
                  className="pl-10 pr-8 py-2 rounded-xl border border-indigo-300 bg-indigo-50 text-sm text-indigo-700 focus:ring-2 focus:ring-indigo-200 w-full outline-none"
                  autoFocus
                />
                <button
                  onClick={() => {
                    setIsCustomSpecFilter(false);
                    setSpecFilter("Tous");
                  }}
                  className="absolute right-2 top-2 text-indigo-400 hover:text-indigo-600"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              // SELECT STANDARD
              <select
                value={specFilter}
                onChange={handleSpecChange}
                className="pl-10 pr-8 py-2 rounded-xl border border-gray-200 bg-white text-sm text-slate-600 focus:ring-2 focus:ring-indigo-100 cursor-pointer appearance-none w-full"
              >
                <option value="Tous">Toutes spécialités</option>
                {/* Liste Officielle */}
                {SPECIALITES.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
                <option value="Autre" className="text-indigo-600 font-bold">
                  + Autre (Rechercher)
                </option>
              </select>
            )}

            {!isCustomSpecFilter && (
              <Filter
                size={14}
                className="absolute right-3 top-3 text-gray-400 pointer-events-none"
              />
            )}
          </div>

          {/* Statut */}
          <div className="relative">
            <Filter
              className="absolute left-3 top-2.5 text-gray-400"
              size={16}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-10 pr-8 py-2 rounded-xl border border-gray-200 bg-white text-sm text-slate-600 focus:ring-2 focus:ring-indigo-100 cursor-pointer appearance-none"
            >
              <option value="Tous">Tous status</option>
              <option value="Actif">Actif</option>
              <option value="En Attente">En Attente</option>
              <option value="Inactif">Inactif</option>
            </select>
          </div>

          {/* Toggle Online */}
          <button
            onClick={() => setOnlineOnly(!onlineOnly)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-sm font-medium ${
              onlineOnly
                ? "bg-green-50 border-green-200 text-green-700 shadow-inner"
                : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
          >
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                onlineOnly ? "bg-green-500 animate-pulse" : "bg-slate-300"
              }`}
            ></div>
            En ligne
          </button>
        </div>
      </div>

      {/* TABLEAU */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-gray-100">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase">
                  Utilisateur
                </th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase">
                  Rôle
                </th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase">
                  Grade
                </th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase">
                  Spécialité
                </th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase">
                  Statut
                </th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">
                    Chargement...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">
                    Aucun résultat.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr
                    key={user._id}
                    className="hover:bg-indigo-50/30 transition-colors"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-100 to-purple-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                            {user.nom.charAt(0).toUpperCase()}
                          </div>
                          <span
                            className={`absolute bottom-0 right-0 w-3 h-3 border-2 border-white rounded-full ${
                              onlineUsers.includes(user._id)
                                ? "bg-green-500"
                                : "bg-slate-300"
                            }`}
                          ></span>
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{user.nom}</p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border 
                        ${
                          user.role === "SuperAdmin"
                            ? "bg-purple-100 text-purple-700 border-purple-200"
                            : user.role === "Coordinateur"
                            ? "bg-blue-100 text-blue-700 border-blue-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="p-4">
                      {user.grade ? (
                        <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded text-xs font-bold">
                          Grade {user.grade}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="p-4 text-sm text-slate-600">
                      {user.specialite || "-"}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        {!user.isActive ? (
                          <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded border border-red-100">
                            Inactif (Bloqué)
                          </span>
                        ) : user.mustChangePassword &&
                          user._id !== currentUser._id ? (
                          <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-100">
                            En Attente
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded border border-green-100">
                            Actif
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      {currentUser?.role === "SuperAdmin" && (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleToggleStatus(user)}
                            className={`p-2 rounded border transition ${
                              user.isActive
                                ? "bg-white text-amber-500 hover:bg-amber-50"
                                : "bg-white text-green-600 hover:bg-green-50"
                            }`}
                          >
                            <Power size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setEditingUser(user);
                              setShowModal(true);
                            }}
                            className="p-2 bg-white border rounded text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(user._id)}
                            className="p-2 bg-white border rounded text-slate-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <UserForm
          userToEdit={editingUser}
          onClose={() => setShowModal(false)}
          onSubmit={handleSave}
          loading={submitting}
        />
      )}
    </div>
  );
};

export default Users;
