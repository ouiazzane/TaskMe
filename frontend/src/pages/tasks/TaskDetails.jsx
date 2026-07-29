import { useState, useEffect, useContext, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import taskService from "../../services/task.service";
import userService from "../../services/user.service";
import AuthContext from "../../context/AuthContext";
import SocketContext from "../../context/SocketContext";
import ChatBox from "../../components/common/ChatBox";
import AutoAssignment from "../../components/assignment/AutoAssignment";
import TaskForm from "../../components/forms/TaskForm";
import api from "../../services/api";
import {
  CheckCircle,
  XCircle,
  UserPlus,
  Flag,
  FileText,
  Download,
  ArrowLeft,
  Car,
  MapPin,
  Calendar,
  Edit2,
  Trash2,
  Shield,
  X,
  DollarSign,
} from "lucide-react";
import toast from "react-hot-toast";
import { format } from "date-fns";

const TaskDetails = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const socket = useContext(SocketContext);
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals State
  const [showRefusModal, setShowRefusModal] = useState(false);
  const [showDelegModal, setShowDelegModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssistant, setShowAssistant] = useState(true);

  // Data Forms
  const [refusMotif, setRefusMotif] = useState("");
  const [delegUser, setDelegUser] = useState([]); // ✅ Array pour Multi-Select
  const [allUsers, setAllUsers] = useState([]);

  const isMyTask = useMemo(() => {
    if (!task || !user) return false;
    return task.assignedTo?.some(
      (u) => String(u._id || u) === String(user._id)
    );
  }, [task, user]);

  // --- 1. ID & Roles ---
  const getSafeId = (objOrString) => {
    if (!objOrString) return "";
    return objOrString._id
      ? objOrString._id.toString()
      : objOrString.toString();
  };
  const myId = useMemo(() => getSafeId(user), [user]);

  const isAdmin = useMemo(
    () => user?.role === "SuperAdmin" || user?.role === "Coordinateur",
    [user]
  );

  const isAuditor = useMemo(() => user?.role === "Auditeur", [user]);

  // --- 2. Etat dyal l-Mission ---
  // Wach l-mission baqa khawya (ma-fiha hta wahed)?
  const isUnassigned = useMemo(() => {
    return !task?.assignedTo || task.assignedTo.length === 0;
  }, [task]);

  // --- 3. Etat dyali ana (ila kont déjà affecté) ---
  const isAssigned = useMemo(() => {
    if (!task?.assignedTo) return false;
    return task.assignedTo.some((u) => getSafeId(u) === myId);
  }, [task, myId]);

  const myStatus = useMemo(() => {
    if (!task?.responses) return null;
    const myResponses = task.responses.filter(
      (r) => getSafeId(r.user) === myId
    );
    return myResponses.length > 0
      ? myResponses[myResponses.length - 1].status
      : null;
  }, [task, myId]);

  const isBlocked = myStatus === "Refusé" || myStatus === "Retiré";

  // --- 4. Logic Finale dyal Chat (HADI LI BGHITI) ---
  const hasChatAccess = useMemo(() => {
    // A. Admin dima 3ndo l-7eq
    if (isAdmin) return true;

    // B. Ila l-mission baqa khawya (ma-fiha hta wahed), ay auditeur i-choufha
    if (isUnassigned && isAuditor) return true;

    // C. Ila l-mission 3mrat, ghir li m-affecté (o ma-mblockich) li i-choufha
    return isAssigned && !isBlocked;
  }, [isAdmin, isUnassigned, isAuditor, isAssigned, isBlocked]);

  const isOriginalAuditor = useMemo(() => {
    if (!task || !task.assignedTo || !user) return false;
    return (
      String(task.assignedTo[0]?._id || task.assignedTo[0]) === String(user._id)
    );
  }, [task, user]);

  // 1. Fetch Task
  const fetchTask = useCallback(async () => {
    try {
      const data = await taskService.getTaskById(id);
      setTask(data);
    } catch (err) {
      console.error("❌ Erreur Fetch:", err);
      toast.error("Impossible de charger la mission");
      navigate("/tasks");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  // 2. Initial Load
  useEffect(() => {
    fetchTask();
    userService.getAllUsers().then((data) => {
      // Uniquement Auditeur + Actif + Pass Changé
      const validAuditors = data.filter(
        (u) =>
          u.role === "Auditeur" &&
          u.isActive === true &&
          u.mustChangePassword === false // <--- HADI
      );
      setAllUsers(validAuditors);
    });
  }, [fetchTask]);

  // 3. Socket Listener
  useEffect(() => {
    if (!socket) {
      console.log("⚠️ [Frontend] Socket pas encore prêt.");
      return;
    }

    console.log("👂 [Frontend] J'écoute l'événement 'task_updated'...");

    const handleUpdate = (updatedTask) => {
      console.log("⚡ [Frontend] SIGNAL REÇU ! ID:", updatedTask._id);

      // Vérifier si c'est la tâche actuelle
      if (updatedTask._id === id) {
        console.log(
          "✅ [Frontend] C'est la bonne tâche ! Mise à jour du state..."
        );
        setTask(updatedTask);
        toast.success(`Statut changé: ${updatedTask.status}`, { icon: "🔄" });
      } else {
        console.log("ℹ️ [Frontend] Ignoré (Concerne une autre tâche)");
      }
    };
    const handleDelete = (data) => {
      const deletedId = data.id || data;
      const actionBy = data.actionBy;

      // واش هادي هي المهمة اللي أنا فاتح دابا؟
      if (deletedId === id) {
        // 🔥 FIX: Toast يبان غير للناس لخرين
        if (user && actionBy !== user._id) {
          toast.error("Cette mission a été supprimée par l'administrateur.", {
            duration: 5000,
            icon: "🚫",
          });
        }

        // Redirect (للجميع)
        navigate("/tasks");
      }
    };

    socket.on("task_updated", handleUpdate);
    socket.on("task_deleted", handleDelete); // <--- Listen Delete

    return () => {
      socket.off("task_updated", handleUpdate);
    };
  }, [socket, id, navigate]);

  // --- ACTIONS ---

  const handleDeleteTask = async () => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette mission ?"))
      return;
    try {
      await taskService.deleteTask(id);
      toast.success("Supprimé !");
      navigate("/tasks");
    } catch {
      toast.error("Erreur suppression");
    }
  };

  const handleUpdateTask = async (formData) => {
    try {
      await taskService.updateTask(id, formData);
      toast.success("Mis à jour !");
      setShowEditModal(false);
      fetchTask();
    } catch {
      toast.error("Erreur modification");
    }
  };

  const handleAction = async (response, data = {}) => {
    try {
      await taskService.respondToTask(id, { response, ...data });
      setShowRefusModal(false);
      setShowDelegModal(false);
      toast.success("Action enregistrée");
    } catch {
      toast.error("Erreur action");
    }
  };

  // Handler Checkbox Délégation
  const toggleDelegate = (uid) => {
    setDelegUser((prev) =>
      prev.includes(uid) ? prev.filter((i) => i !== uid) : [...prev, uid]
    );
  };

  const handleRemoveAuditor = async (userId) => {
    if (!window.confirm("Retirer cet auditeur ?")) return;
    try {
      await api.put("/tasks/remove-auditor", { taskId: id, userId });
      toast.success("Auditeur retiré");
      // Le socket va mettre à jour l'écran tout seul
    } catch {
      toast.error("Erreur");
    }
  };

  // ✅ CORRECTION DOWNLOAD PDF
  const handleDownload = () => {
    if (task?.fichier_joint) {
      // Remplacer les backslashes (\) par des slashes (/) pour l'URL
      const filePath = task.fichier_joint.replace(/\\/g, "/");
      window.open(`http://localhost:5000/${filePath}`, "_blank");
    }
  };

  if (loading) return <div className="p-10 text-center">Chargement...</div>;
  if (!task) return null;

  // 🔥 LOGIC INTELLIGENTE POUR LES BOUTONS 🔥
  // On cherche MA dernière réponse dans l'historique (Même si c'est le Cron qui l'a mise)

  // Est-ce que la tâche est terminée ou refusée globalement ?
  const isClosed = task.status === "Refusé";

  const needsToRespond =
    isMyTask && myStatus !== "Accepté" && myStatus !== "Terminé";

  // Si j'ai déjà un statut (Accepté, Refusé, Terminé), je ne peux plus "Répondre"
  // Sauf si j'ai été retiré et remis

  const haveIAccepted = myStatus === "Accepté";

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      {/* Header */}
      <div className="flex justify-between items-start">
        <button
          onClick={() => navigate("/tasks")}
          className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 mb-4"
        >
          <ArrowLeft size={18} /> Retour
        </button>
        {isAdmin && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowEditModal(true)}
              className="p-2 bg-white rounded border hover:bg-slate-50"
            >
              <Edit2 size={18} />
            </button>
            <button
              onClick={handleDeleteTask}
              className="p-2 bg-white rounded border hover:text-red-600"
            >
              <Trash2 size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Main Info */}
      <div className="glass-panel p-8 rounded-3xl border border-white/60">
        <div className="flex items-center gap-3 mb-4">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
              task.status === "Affecté"
                ? "bg-blue-100 text-blue-700"
                : task.status === "Accepté"
                ? "bg-green-100 text-green-700"
                : task.status === "Refusé"
                ? "bg-red-100 text-red-700"
                : task.status === "Terminé"
                ? "bg-slate-200 text-slate-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {task.status}
          </span>
          <span className="text-slate-400 text-xs font-mono">
            ID: {task._id.slice(-6)}
          </span>
        </div>

        <h1 className="text-3xl font-bold text-slate-800 mb-6">{task.titre}</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-600">
          <div className="space-y-3">
            <p className="flex gap-2">
              <FileText size={16} className="text-indigo-500" /> {task.type}
            </p>
            <p className="flex gap-2">
              <MapPin size={16} className="text-red-500" /> {task.lieu}
            </p>
            <p className="flex gap-2">
              <Calendar size={16} className="text-green-500" /> Du{" "}
              {format(new Date(task.date_debut), "dd/MM/yyyy")} à{" "}
              {task.heure_debut} au{" "}
              {format(new Date(task.date_fin), "dd/MM/yyyy")} à {task.heure_fin}
            </p>
          </div>
          <div className="space-y-3">
            <p className="flex gap-2">
              <Car size={16} className="text-blue-500" />{" "}
              {task.vehicule
                ? `${task.vehicule.marque} (${task.vehicule.matricule})`
                : "Pas de véhicule"}
            </p>
            {task.fichier_joint && (
              <button
                onClick={handleDownload}
                className="text-indigo-600 underline flex items-center gap-1"
              >
                <Download size={14} /> Télécharger PDF
              </button>
            )}
            <span className="flex items-center gap-2 font-medium text-slate-700">
              <DollarSign size={16} className="text-green-600" /> Rémunérée:{" "}
              {task.remuneree ? "Oui" : "Non"}
            </span>
          </div>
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

        {/* EQUIPE ASSIGNÉE */}
        {task.assignedTo?.length > 0 && (
          <div className="col-span-1 md:col-span-2 mt-4 p-4 bg-slate-50 rounded-xl">
            <h4 className="font-bold text-slate-500 text-xs uppercase mb-2">
              Équipe
            </h4>
            <div className="flex flex-wrap gap-2 font-bold text-slate-500 text-xs mb-2">
              {task.assignedTo.map((u) => (
                <span
                  key={u._id}
                  className="bg-white px-3 py-1 rounded-lg border flex items-center gap-2"
                >
                  {u.nom}
                  <br />
                  Email: {u.email}
                  <br />
                  Téléphone: {u.tel}
                  {/* Bouton X pour Admin (Fix 4) */}
                  {isAdmin && (
                    <button
                      onClick={() => handleRemoveAuditor(u._id)}
                      className="text-red-500 hover:bg-red-50 rounded-full p-1"
                    >
                      <X size={14} />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 🔥 ACTIONS AUDITEUR (FIX) 🔥 */}
        {isMyTask && !isClosed && (
          <div className="flex flex-wrap gap-3 mt-6 pt-4 border-t">
            {/* Cas 1: Je dois répondre (Même si j'avais refusé avant, si je suis là c'est qu'on m'a remis) */}
            {needsToRespond && (
              <>
                <button
                  onClick={() => handleAction("Accepté")}
                  className="btn-primary w-auto bg-green-600"
                >
                  Accepter la mission
                </button>
                <button
                  onClick={() => setShowRefusModal(true)}
                  className="btn-primary w-auto bg-red-500"
                >
                  Refuser
                </button>
              </>
            )}

            {/* Cas 2: J'ai accepté (Je travaille) */}
            {haveIAccepted && (
              <>
                {haveIAccepted && isOriginalAuditor && (
                  <button
                    onClick={() => {
                      setDelegUser([]);
                      setShowDelegModal(true);
                    }}
                    className="btn-primary w-auto bg-amber-500"
                  >
                    Ajouter un collègue
                  </button>
                )}

                <button
                  onClick={() => handleAction("Terminé")}
                  className="btn-primary w-auto bg-slate-800 ml-auto"
                >
                  Terminer
                </button>
              </>
            )}

            {/* CAS 3 : SI JE SUIS REFUSÉ (Auto ou Manuel), JE NE VOIS RIEN (Ou un msg) */}
            {myStatus === "Refusé" && (
              <p className="text-red-500 text-sm font-bold bg-red-50 p-2 rounded">
                ⛔ Vous avez refusé cette tâche (ou délai dépassé).
              </p>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {hasChatAccess ? (
            <div>
              <h3 className="text-lg font-bold text-slate-700 mb-4">
                Discussion de mission
              </h3>
              <ChatBox contextId={id} title={`Chat: ${task.titre}`} />
            </div>
          ) : (
            <div className="h-[400px] flex flex-col items-center justify-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-400">
              <span className="text-4xl mb-2">🚫</span>
              <p className="font-medium text-center px-4">
                Accès restreint à la discussion.
              </p>
              <p className="text-xs mt-1">
                Vous ne pouvez plus voir le chat car vous avez refusé la mission
                ou vous avez été retiré.
              </p>
            </div>
          )}
        </div>

        {/* Historique Réponses */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-full">
            <h3 className="font-bold text-slate-700 mb-4">Réponses</h3>
            <div className="space-y-3">
              {task.responses
                ?.slice()
                .reverse()
                .map((resp, i) => {
                  const nom = resp.user?.nom || "Inconnu";
                  // Check si c'est un retrait
                  const isRetire = resp.status === "Retiré";

                  return (
                    <div
                      key={i}
                      className={`text-sm p-3 rounded-xl border ${
                        isRetire
                          ? "bg-gray-100 border-gray-200 opacity-70"
                          : "bg-slate-50 border-slate-100"
                      }`}
                    >
                      <div className="flex justify-between font-bold text-slate-700 mb-1">
                        <span
                          className={
                            isRetire ? "line-through text-gray-500" : ""
                          }
                        >
                          {nom}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full uppercase ${
                            resp.status === "Refusé"
                              ? "bg-red-100 text-red-600"
                              : resp.status === "Accepté"
                              ? "bg-green-100 text-green-600"
                              : isRetire
                              ? "bg-gray-300 text-gray-700" // Couleur Grise pour Retiré
                              : "bg-blue-100 text-blue-600"
                          }`}
                        >
                          {resp.status}
                        </span>
                      </div>

                      {/* Afficher motif si Refusé ou Retiré */}
                      {(resp.motif || isRetire) && (
                        <p className="text-xs text-slate-500 italic mt-1">
                          {isRetire
                            ? "🚫 Retiré de la mission"
                            : `"${resp.motif}"`}
                        </p>
                      )}

                      <div className="text-right text-[10px] text-slate-400 mt-1">
                        {resp.date
                          ? format(new Date(resp.date), "dd/MM/yyyy à HH:mm")
                          : "-"}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="mt-8 pt-8 border-t">
          <button
            onClick={() => setShowAssistant(!showAssistant)}
            className="text-indigo-600 font-bold text-sm mb-4"
          >
            {showAssistant ? "Masquer Assistant" : "Afficher Assistant"}
          </button>
          {showAssistant && (
            <AutoAssignment
              taskId={id}
              currentAssigned={task.assignedTo || []}
            />
          )}
        </div>
      )}

      {/* --- MODALS --- */}

      {/* Refus */}
      {showRefusModal && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center">
          <div className="bg-white p-6 rounded-xl w-96 shadow-2xl">
            <h3 className="font-bold mb-2">Motif du refus</h3>
            <textarea
              className="input-hot w-full min-h-[100px]"
              value={refusMotif}
              onChange={(e) => setRefusMotif(e.target.value)}
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setShowRefusModal(false)}
                className="px-4 py-2 border rounded"
              >
                Annuler
              </button>
              <button
                disabled={!refusMotif}
                onClick={() => handleAction("Refusé", { motif: refusMotif })}
                className="px-4 py-2 bg-red-600 text-white rounded"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Délégation (Multi Checkbox) */}
      {showDelegModal && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center">
          <div className="bg-white p-6 rounded-2xl w-96 shadow-2xl">
            <h3 className="font-bold mb-4">Ajouter / Déléguer</h3>
            <div className="max-h-60 overflow-y-auto space-y-2 mb-4 border p-2 rounded">
              {allUsers
                .filter(
                  (u) =>
                    u._id !== user._id &&
                    !task.assignedTo.some((a) => a._id === u._id)
                )
                .map((u) => (
                  <label
                    key={u._id}
                    className="flex items-center gap-2 p-2 hover:bg-slate-50 cursor-pointer rounded"
                  >
                    <input
                      type="checkbox"
                      checked={delegUser.includes(u._id)}
                      onChange={() => toggleDelegate(u._id)}
                      className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
                    />
                    <span>{u.nom}</span>
                  </label>
                ))}
              {allUsers.filter(
                (u) =>
                  u._id !== user._id &&
                  !task.assignedTo.some((a) => a._id === u._id)
              ).length === 0 && (
                <p className="text-xs text-slate-400 text-center">
                  Aucun autre auditeur disponible.
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowDelegModal(false)}
                className="px-4 py-2 border rounded"
              >
                Annuler
              </button>
              <button
                disabled={delegUser.length === 0}
                onClick={() =>
                  handleAction("Délégué", { delegateToId: delegUser })
                }
                className="px-4 py-2 bg-amber-500 text-white rounded"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <TaskForm
          taskToEdit={task}
          onClose={() => setShowEditModal(false)}
          onSubmit={handleUpdateTask}
        />
      )}
    </div>
  );
};

export default TaskDetails;
