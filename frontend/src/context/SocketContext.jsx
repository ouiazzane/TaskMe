import { createContext, useEffect, useContext, useMemo } from "react";
import io from "socket.io-client";
import AuthContext from "./AuthContext";
import toast from "react-hot-toast";

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user, logout } = useContext(AuthContext);

  // 🔥 1. نجيبو الـ URL ديال الباكياند من الـ Environment Variables
  // ف Vite خاص ضروري تبدا بـ VITE_
  const SOCKET_URL =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

  const socket = useMemo(() => {
    if (!user) return null;

    return io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      autoConnect: false,
    });
  }, [user?._id, SOCKET_URL]); // زدنا SOCKET_URL هنا باش يلا تبدلات يتبدل السوكيط

  useEffect(() => {
    if (!socket) return;

    socket.connect();

    socket.on("connect", () => {
      if (user && user._id) {
        socket.emit("register_user", user._id);
      }
    });

    // 🔥 ÉCOUTER LE KICK (DÉSACTIVATION) 🔥
    socket.on("force_logout", (message) => {
      toast.error(message, { duration: 6000, icon: "🚫" });
      sessionStorage.setItem("login_alert", message);
      logout();
      window.location.href = "/login";
    });

    // 🔥 B. KICK COLLECTIF (MAINTENANCE) - Style Inline
    socket.on("maintenance_started", (message) => {
      if (user && user.role === "Auditeur") {
        // 1. Khbbi l-message f Session
        sessionStorage.setItem("login_alert", message);

        // 2. Logout
        logout();

        // 3. Force Redirect
        window.location.href = "/login";
      } else {
        toast("Mode Maintenance Activé", {
          icon: "🛠️",
          style: { background: "#333", color: "#fff" },
        });
      }
    });

    socket.on("connect_error", (err) => {
      console.error("❌ Socket Error:", err.message);
    });

    return () => {
      socket.off("force_logout");
      socket.off("maintenance_started");
      socket.off("connect_error");
      socket.disconnect();
    };
  }, [socket, user, logout]);

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
};

export default SocketContext;
