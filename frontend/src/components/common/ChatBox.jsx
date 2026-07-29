import { useState, useEffect, useContext, useRef } from "react";
import AuthContext from "../../context/AuthContext";
import SocketContext from "../../context/SocketContext";
import chatService from "../../services/chat.service";
import api from "../../services/api";
import { format } from "date-fns";
import {
  Send,
  Mic,
  StopCircle,
  Check,
  CheckCheck,
  Paperclip,
  FileText,
  X,
  Maximize2,
  Trash2,
} from "lucide-react";
// eslint-disable-next-line
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";

const ChatBox = ({ contextId, title }) => {
  const { user } = useContext(AuthContext);
  const socket = useContext(SocketContext);

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  // --- NOUVEAU STATE POUR LA LIGHTBOX ---
  const [previewImage, setPreviewImage] = useState(null); // URL de l'image ouverte

  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const [recordingUser, setRecordingUser] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);

  // ... (Initial Load, Socket Events... Garde tout ça comme avant) ...
  useEffect(() => {
    const initChat = async () => {
      try {
        const data = await chatService.getMessages(contextId);
        setMessages(data);
        await api.put("/chat/read", { contextId });
      } catch (err) {
        console.error(err);
      }
    };
    initChat();
  }, [contextId]);

  useEffect(() => {
    if (!socket) return;
    const roomName = contextId || "general";
    socket.emit("join_room", roomName);

    const handleReceive = (newMsg) => {
      // 🔥 FIX LOGIC DE MATCHING 🔥
      // كانقارنو واش الميساج تابع للتاش الحالية أو الشانيل الحالي
      const isTaskMatch = newMsg.task === contextId;
      const isChannelMatch = newMsg.channel === contextId;

      // حالة خاصة: إلا كان contextId هو "general" والميساج channel ديالو "general"
      const isGeneralFallback =
        (contextId === "general" || !contextId) &&
        !newMsg.task &&
        (newMsg.channel === "general" || !newMsg.channel);

      if (isTaskMatch || isChannelMatch || isGeneralFallback) {
        setMessages((prev) => {
          // باش مايتعاودش الميساج إلا ديجا زدناه (Optimistic)
          if (prev.some((m) => m._id === newMsg._id)) return prev;
          return [...prev, newMsg];
        });

        // Mark as read if not me
        if (newMsg.sender._id !== user._id) {
          api.put("/chat/read", { contextId });
        }
      }
    };

    const handleDelete = (deletedMsgId) => {
      setMessages((prev) => prev.filter((m) => m._id !== deletedMsgId));
    };

    const handleReadUpdate = ({ readByUserId, room }) => {
      if (room === (contextId || "general")) {
        setMessages((prev) =>
          prev.map((msg) => {
            if (!msg.readBy.includes(readByUserId))
              return { ...msg, readBy: [...msg.readBy, readByUserId] };
            return msg;
          }),
        );
      }
    };

    const handleTyping = ({ user: username, room }) => {
      // Vérifier si le signal vient de la MÊME room que celle affichée
      if (room === roomName && username !== user.nom) {
        setTypingUser(username);
      }
    };
    const handleStopTyping = () => setTypingUser(null);
    const handleRecording = ({ user: username, room }) => {
      if (room === roomName && username !== user.nom) {
        setRecordingUser(username);
      }
    };
    const handleStopRecording = () => setRecordingUser(null);

    socket.on("receive_message", handleReceive);
    socket.on("messages_read_update", handleReadUpdate);
    socket.on("message_deleted", handleDelete);
    socket.on("display_typing", handleTyping);
    socket.on("hide_typing", handleStopTyping);
    socket.on("display_recording", handleRecording);
    socket.on("hide_recording", handleStopRecording);

    return () => {
      socket.off("receive_message", handleReceive);
      socket.off("messages_read_update", handleReadUpdate);
      socket.off("message_deleted", handleDelete);
      socket.off("display_typing");
      socket.off("hide_typing");
      socket.off("display_recording");
      socket.off("hide_recording");
    };
  }, [socket, contextId, user._id, user.nom]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser, recordingUser]);

  const handleInputChange = (e) => {
    setText(e.target.value);
    if (!socket) return;
    const room = contextId || "general";
    if (!isTyping) {
      setIsTyping(true);
      socket.emit("typing", { room, user: user.nom });
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit("stop_typing", { room });
    }, 2000);
  };

  const handleDeleteMessage = async (msgId) => {
    if (!window.confirm("Supprimer ce message pour tout le monde ?")) return;
    try {
      await chatService.deleteMessage(msgId);
      // Socket s'occupe de la mise à jour visuelle
    } catch {
      toast.error("Erreur suppression");
    }
  };

  const sendFile = async (file, typeOverride = null) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("taskId", contextId === "general" ? "null" : contextId);
    let type = "file";
    if (file.type.startsWith("image/")) type = "image";
    else if (file.type.startsWith("audio/")) type = "audio";
    if (typeOverride) type = typeOverride;
    formData.append("type", type);
    try {
      await api.post("/chat/file", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (socket) socket.emit("stop_typing", { room: contextId || "general" });
    } catch (e) {
      console.error("Erreur:", e);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/mp3",
        });
        const audioFile = new File([audioBlob], "voice.mp3", {
          type: "audio/mp3",
        });
        await sendFile(audioFile, "audio");
        if (socket)
          socket.emit("stop_recording", { room: contextId || "general" });
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      setIsRecording(true);
      if (socket)
        socket.emit("recording", {
          room: contextId || "general",
          user: user.nom,
        });
    } catch {
      alert("Microphone inaccessible.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSendText = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await chatService.sendTextMessage(text, contextId);
      setText("");
      if (socket) socket.emit("stop_typing", { room: contextId || "general" });
    } catch (err) {
      console.error(err);
    }
  };

  const renderTicks = (msg) => {
    if (msg.sender._id !== user._id) return null;
    const hasBeenRead = msg.readBy && msg.readBy.length > 0;
    return (
      <span
        className={`ml-1 text-[10px] ${
          hasBeenRead ? "text-blue-400" : "text-slate-400"
        }`}
      >
        {hasBeenRead ? <CheckCheck size={14} /> : <Check size={14} />}
      </span>
    );
  };

  return (
    <>
      <div className="flex flex-col h-[500px] bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 bg-slate-50 border-b flex justify-between items-center h-16">
          <span className="font-bold text-slate-700">{title}</span>
          <div className="flex items-center gap-2">
            {recordingUser ? (
              <div className="flex items-center gap-2 text-red-500 animate-pulse text-xs font-medium">
                <Mic size={14} /> {recordingUser}...
              </div>
            ) : typingUser ? (
              <span className="text-xs text-indigo-500 animate-pulse font-medium">
                {typingUser}...
              </span>
            ) : (
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-100/50">
          {messages.map((msg, idx) => {
            const isMe = msg.sender._id === user._id;
            return (
              // AJOUT DU GROUPE 'group' POUR LE HOVER
              <div
                key={idx}
                className={`flex ${
                  isMe ? "justify-end" : "justify-start"
                } group relative items-center`}
              >
                {/* --- BOUTON DELETE (Apparaît au survol si c'est moi) --- */}
                {isMe && (
                  <button
                    onClick={() => handleDeleteMessage(msg._id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 mr-2 text-slate-400 hover:text-red-500 transition-opacity"
                    title="Supprimer pour tout le monde"
                  >
                    <Trash2 size={14} />
                  </button>
                )}

                <div
                  className={`max-w-[75%] p-3 rounded-2xl text-sm shadow-sm relative ${
                    isMe
                      ? "bg-indigo-600 text-white rounded-br-none"
                      : "bg-white text-slate-800 rounded-bl-none border"
                  }`}
                >
                  {!isMe && (
                    <p className="text-[10px] font-bold text-indigo-500 mb-1">
                      {msg.sender.nom}
                    </p>
                  )}
                  {/* --- IMAGE (THUMBNAIL STYLE) --- */}
                  {msg.type === "image" && (
                    <div
                      className="mt-1 relative group cursor-zoom-in overflow-hidden rounded-lg"
                      onClick={() =>
                        setPreviewImage(
                          `https://taskme-app.vercel.app/${msg.fileUrl.replace(
                            /\\/g,
                            "/",
                          )}`,
                        )
                      }
                    >
                      <img
                        src={`https://taskme-app.vercel.app/${msg.fileUrl.replace(
                          /\\/g,
                          "/",
                        )}`}
                        alt="attachment"
                        className="h-32 w-48 object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Maximize2
                          className="text-white drop-shadow-md"
                          size={20}
                        />
                      </div>
                    </div>
                  )}

                  {msg.type === "text" && <p>{msg.content}</p>}
                  {msg.type === "audio" && (
                    <audio
                      controls
                      src={`https://taskme-app.vercel.app/${msg.fileUrl.replace(
                        /\\/g,
                        "/",
                      )}`}
                      className="h-8 w-48 mt-1 rounded"
                    />
                  )}
                  {msg.type === "file" && (
                    <a
                      href={`https://taskme-app.vercel.app/${msg.fileUrl.replace(
                        /\\/g,
                        "/",
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex items-center gap-2 p-2 rounded-lg mt-1 transition ${
                        isMe
                          ? "bg-indigo-500 hover:bg-indigo-400"
                          : "bg-slate-100 hover:bg-slate-200 text-indigo-600"
                      }`}
                    >
                      <FileText size={18} />
                      <span className="truncate max-w-[150px] underline">
                        {msg.content}
                      </span>
                    </a>
                  )}

                  <div
                    className={`flex items-center justify-end gap-1 mt-1 ${
                      isMe ? "text-indigo-200" : "text-slate-400"
                    }`}
                  >
                    <span className="text-[10px]">
                      {format(new Date(msg.createdAt), "dd/MM/yyyy à HH:mm")}
                    </span>
                    {renderTicks(msg)}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <form
          onSubmit={handleSendText}
          className="p-3 bg-white border-t flex items-center gap-2"
        >
          <label className="cursor-pointer p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-full transition">
            <input
              type="file"
              className="hidden"
              ref={fileInputRef}
              onChange={(e) => {
                if (e.target.files[0]) {
                  sendFile(e.target.files[0]);
                  fileInputRef.current.value = "";
                }
              }}
            />
            <Paperclip size={20} />
          </label>
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-2 rounded-full transition shadow-sm ${
              isRecording
                ? "bg-red-500 text-white animate-pulse"
                : "text-slate-400 hover:text-indigo-600 hover:bg-slate-100"
            }`}
          >
            {isRecording ? <StopCircle size={20} /> : <Mic size={20} />}
          </button>
          <input
            type="text"
            value={text}
            onChange={handleInputChange}
            placeholder={isRecording ? "Enregistrement..." : "Message..."}
            disabled={isRecording}
            className="flex-1 bg-slate-50 border-none rounded-full px-4 py-2.5 focus:ring-2 focus:ring-indigo-100 outline-none text-sm"
          />
          <button
            type="submit"
            disabled={isRecording || !text.trim()}
            className="bg-indigo-600 text-white p-2.5 rounded-full hover:bg-indigo-700 shadow-md"
          >
            <Send size={18} />
          </button>
        </form>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {previewImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPreviewImage(null)}
          >
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-6 right-6 text-white/70 hover:text-white bg-black/50 p-2 rounded-full"
            >
              <X size={32} />
            </button>
            <img
              src={previewImage}
              alt="Preview"
              className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ChatBox;
