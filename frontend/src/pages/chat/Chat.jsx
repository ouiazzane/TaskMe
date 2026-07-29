import { useState, useEffect, useContext } from "react";
import ChatBox from "../../components/common/ChatBox";
import channelService from "../../services/channel.service";
import AuthContext from "../../context/AuthContext";
import SocketContext from "../../context/SocketContext";
import userService from "../../services/user.service"; // Jib service user
import { SPECIALITES } from "../../utils/constants"; // LISTE DES SPECIALITÉS
import {
  Hash,
  MessageSquare,
  Plus,
  Trash2,
  Shield,
  Coffee,
  Volume2,
  Edit2,
  Lock,
  Check,
} from "lucide-react"; // Ajout Volume2
import toast from "react-hot-toast";
// eslint-disable-next-line
import { motion, AnimatePresence } from "framer-motion";

const Chat = () => {
  console.log("🚩 [Chat.jsx] Component chargé !");
  const { user } = useContext(AuthContext);
  const socket = useContext(SocketContext);
  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editingChannel, setEditingChannel] = useState(null);

  // MODAL STATES AJOUTÉS
  const [isPrivate, setIsPrivate] = useState(false);
  const [selectedSpecs, setSelectedSpecs] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]); // List bach n-affichiw

  // 1. Fetch Channels
  // ...
  const fetchChannels = async () => {
    console.log("1️⃣ Démarrage fetchChannels..."); // <--- LOG 1

    try {
      console.log("2️⃣ Appel channelService.getChannels()..."); // <--- LOG 2
      const data = await channelService.getChannels();

      console.log("3️⃣ Réponse reçue du Service :", data); // <--- LOG 3

      if (Array.isArray(data)) {
        setChannels(data);
        console.log(
          "4️⃣ State Channels mis à jour avec " + data.length + " salons.",
        );
      } else {
        console.error("⚠️ Attention: Data n'est pas un tableau!", data);
      }

      if (!activeChannel && data.length > 0) {
        const general = data.find((c) => c.name === "Général") || data[0];
        setActiveChannel(general);
      }
    } catch (err) {
      console.error("❌ ERREUR FETCH:", err); // <--- LOG ERREUR
      toast.error("Erreur chargement salons");
    } finally {
      console.log("5️⃣ Fin du chargement (setLoading false)"); // <--- LOG 5
      setLoading(false);
    }
  };

  // Load Users pour le Modal
  useEffect(() => {
    userService.getAllUsers().then((data) => setAllUsers(data));
  }, []);

  useEffect(() => {
    console.log("🔄 useEffect déclenché");
    fetchChannels();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleUpdate = () => {
      console.log("🔄 Mise à jour des salons reçue");
      fetchChannels(); // Recharger la liste
    };

    socket.on("channels_updated", handleUpdate);

    return () => {
      socket.off("channels_updated", handleUpdate);
    };
  }, [socket]);

  // 1. Fonction Open Modal pour Modification
  // GESTION MODAL
  const openEditModal = (e, ch) => {
    e.stopPropagation();
    setEditingChannel(ch);
    setNewName(ch.name);
    setNewDesc(ch.description || "");
    // Load existing permissions
    setIsPrivate(ch.type === "private");
    setSelectedSpecs(ch.allowedSpecialites || []);
    setSelectedUsers(ch.allowedUsers || []);
    setShowModal(true);
  };

  // 2. Handle Create OR Update
  const handleSaveChannel = async (e) => {
    e.preventDefault();

    // Validation
    if (isPrivate && selectedSpecs.length === 0 && selectedUsers.length === 0) {
      return toast.error(
        "Sélectionnez au moins une spécialité ou un utilisateur pour un salon privé.",
      );
    }

    const payload = {
      name: newName,
      description: newDesc,
      type: isPrivate ? "private" : "public",
      allowedSpecialites: isPrivate ? selectedSpecs : [],
      allowedUsers: isPrivate ? selectedUsers : [],
    };

    try {
      if (editingChannel) {
        await channelService.updateChannel(editingChannel._id, payload);
        toast.success("Modifié !");
      } else {
        await channelService.createChannel(payload);
        toast.success("Créé !");
      }
      // Reset & Close
      setShowModal(false);
      setEditingChannel(null);
      setNewName("");
      setNewDesc("");
      setIsPrivate(false);
      setSelectedSpecs([]);
      setSelectedUsers([]);
      fetchChannels();
    } catch {
      toast.error("Erreur");
    }
  };

  // 3. Delete Channel
  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!confirm("Supprimer ?")) return;
    try {
      await channelService.deleteChannel(id);
      toast.success("Supprimé");

      // Refresh
      await fetchChannels();

      // Si on a supprimé l'actif, revenir au défaut
      if (activeChannel?._id === id) setActiveChannel(null); // useEffect le remettra au 1er
    } catch {
      toast.error("Erreur");
    }
  };

  const getIcon = (name) => {
    const n = name.toLowerCase();
    if (n.includes("général")) return MessageSquare;
    if (n.includes("annonces")) return Volume2;
    if (n.includes("support") || n.includes("it")) return Shield;
    if (n.includes("détente")) return Coffee;
    return Hash;
  };

  // Helper Toggle
  const toggleSpec = (s) =>
    setSelectedSpecs((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );
  const toggleUser = (id) =>
    setSelectedUsers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  if (loading)
    return (
      <div className="p-10 text-center text-slate-500">
        Chargement des salons...
      </div>
    );

  return (
    <div className="h-[calc(100vh-140px)] flex gap-6 animate-fade-in">
      {/* 1. SIDEBAR */}
      <div className="w-72 glass-panel rounded-3xl p-4 flex flex-col border border-white/60 glass-panel">
        <div className="flex justify-between items-center mb-4 px-2 pt-2">
          <h2 className="text-lg font-bold text-slate-700 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-indigo-500 rounded-full"></span>{" "}
            Salons
          </h2>
          {user?.role !== "Auditeur" && (
            <button
              onClick={() => setShowModal(true)}
              className="p-1.5 bg-white rounded-full shadow-sm hover:text-indigo-600 border"
            >
              <Plus size={18} />
            </button>
          )}
        </div>

        <div className="space-y-1 overflow-y-auto flex-1 pr-1 custom-scrollbar">
          {channels.map((ch) => {
            const Icon = getIcon(ch.name);
            const isActive = activeChannel?._id === ch._id;
            return (
              <div key={ch._id} className="relative group">
                <button
                  onClick={() => setActiveChannel(ch)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all text-left border ${
                    isActive
                      ? "bg-white border-indigo-200 shadow-md text-indigo-700"
                      : "border-transparent text-slate-500 hover:bg-white/60 hover:text-indigo-600"
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl ${
                      isActive ? "bg-indigo-100" : "bg-slate-100"
                    }`}
                  >
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate">#{ch.name}</p>
                    <p className="text-[10px] opacity-70 truncate max-w-[140px]">
                      {ch.description}
                    </p>
                  </div>
                </button>

                {/* 🔥 BOUTONS D'ACTION (Apparaissent au Hover) */}
                {!ch.isDefault && user?.role !== "Auditeur" && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                    {/* BOUTON MODIFIER */}
                    <button
                      onClick={(e) => openEditModal(e, ch)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                    >
                      <Edit2 size={14} />
                    </button>
                    {/* BOUTON SUPPRIMER */}
                    <button
                      onClick={(e) => handleDelete(e, ch._id)}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. CHAT AREA */}
      <div className="flex-1">
        {activeChannel ? (
          <ChatBox
            key={activeChannel._id} // Force le rafraichissement
            contextId={activeChannel._id} // ID du salon
            title={`#${activeChannel.name}`}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-400">
            Sélectionnez un salon
          </div>
        )}
      </div>

      {/* MODAL */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="bg-white p-6 rounded-3xl w-[500px] shadow-2xl border border-white/60 max-h-[90vh] overflow-y-auto custom-scrollbar">
              <h3 className="font-bold text-xl mb-4 text-slate-800">
                {editingChannel ? "Modifier le Salon" : "Nouveau Salon"}
              </h3>

              <form onSubmit={handleSaveChannel} className="space-y-4">
                {/* NOM & DESC */}
                <div className="space-y-3">
                  <input
                    className="input-hot w-full"
                    placeholder="Nom du salon (#...)"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                  />
                  <input
                    className="input-hot w-full"
                    placeholder="Description courte"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                  />
                </div>

                {/* TOGGLE PRIVÉ */}
                <div
                  className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer"
                  onClick={() => setIsPrivate(!isPrivate)}
                >
                  <div
                    className={`w-10 h-6 rounded-full flex items-center p-1 transition-all ${isPrivate ? "bg-indigo-600 justify-end" : "bg-slate-300 justify-start"}`}
                  >
                    <div className="w-4 h-4 bg-white rounded-full shadow"></div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
                      {isPrivate ? (
                        <Lock size={14} className="text-amber-500" />
                      ) : (
                        <Hash size={14} />
                      )}
                      {isPrivate
                        ? "Salon Privé (Restreint)"
                        : "Salon Public (Tout le monde)"}
                    </p>
                  </div>
                </div>

                {/* ZONE DE PERMISSIONS (Si Privé) */}
                {isPrivate && (
                  <div className="space-y-4 border-t pt-4">
                    {/* 1. PAR SPÉCIALITÉ */}
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase mb-2">
                        Accès par Spécialité (Automatique)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {SPECIALITES.map((spec) => (
                          <button
                            key={spec}
                            type="button"
                            onClick={() => toggleSpec(spec)}
                            className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${selectedSpecs.includes(spec) ? "bg-indigo-100 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-500"}`}
                          >
                            {spec} {selectedSpecs.includes(spec) && "✓"}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2. PAR UTILISATEUR */}
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase mb-2">
                        Accès par Membre (Exception)
                      </p>
                      <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-1 custom-scrollbar">
                        {allUsers.map((u) => (
                          <div
                            key={u._id}
                            onClick={() => toggleUser(u._id)}
                            className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg cursor-pointer"
                          >
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center ${selectedUsers.includes(u._id) ? "bg-indigo-600 border-indigo-600" : "border-slate-300"}`}
                            >
                              {selectedUsers.includes(u._id) && (
                                <Check size={10} className="text-white" />
                              )}
                            </div>
                            <span className="text-sm text-slate-600 truncate">
                              {u.nom}{" "}
                              <span className="text-xs text-slate-400">
                                ({u.role})
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-slate-500 hover:bg-slate-50 rounded-lg"
                  >
                    Annuler
                  </button>
                  <button type="submit" className="btn-primary w-auto px-6">
                    {editingChannel ? "Sauvegarder" : "Créer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Chat;
