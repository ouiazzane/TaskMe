const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");
const cookieParser = require("cookie-parser");
const connectDB = require("./config/db.js");
const createRootAdmin = require("./utils/seeder");

// Imports Routes
const userRoutes = require("./routes/userRoutes");
const taskRoutes = require("./routes/taskRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const chatRoutes = require("./routes/chatRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const statsRoutes = require("./routes/statsRoutes");
const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profileRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");
const historyRoutes = require("./routes/historyRoutes");
const settingsRoutes = require("./routes/settingsRoutes");

const startCronJobs = require("./utils/cronScheduler");

dotenv.config();
connectDB().then(() => {
  createRootAdmin();
});

const app = express();
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

// Middleware CORS Express
const allowedOrigins = [frontendUrl, "https://taskme-frontend.vercel.app"];
app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error("CORS Policy Error"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  }),
);

app.use(express.json());
app.use(cookieParser());

// Config Socket.io
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Map: userId -> socket.id
const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("🟢 Socket connecté:", socket.id);

  // 1. REGISTER USER (Status En ligne)
  // Frontend khassu y-sifet "register_user" mlli y-dkhel l-app
  socket.on("register_user", (userId) => {
    if (userId) {
      socket.userId = userId;
      onlineUsers.set(userId, socket.id);
      io.emit("user_status_change", { userId, status: "online" });
      console.log(`👤 User ${userId} is Online`);
    }
  });

  // 2. JOIN ROOM (Chat / Tâche / Channel) - HADI LI KANT NAQSA
  socket.on("join_room", (room) => {
    if (room && room !== "null") {
      socket.join(room); // <--- L'instruction magique
      console.log(`🔌 Socket ${socket.id} a rejoint la room: ${room}`);
    }
  });

  // 3. TYPING & RECORDING
  socket.on("typing", ({ room, user }) => {
    if (room) socket.to(room).emit("display_typing", { room, user });
  });

  socket.on("stop_typing", ({ room }) => {
    if (room) socket.to(room).emit("hide_typing", { room });
  });

  socket.on("recording", ({ room, user }) => {
    if (room) socket.to(room).emit("display_recording", { room, user });
  });

  socket.on("stop_recording", ({ room }) => {
    if (room) socket.to(room).emit("hide_recording", { room });
  });

  // 4. DECONNEXION
  socket.on("disconnect", () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      io.emit("user_status_change", {
        userId: socket.userId,
        status: "offline",
      });
      console.log(`🔴 User ${socket.userId} is Offline`);
    }
  });
});

app.set("io", io);

app.get("/api/users/online", (req, res) => {
  const onlineIds = Array.from(onlineUsers.keys());
  res.json(onlineIds);
});

// Routes API
app.use("/api/users", userRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

startCronJobs(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server Socket+Express démarré sur le port ${PORT}`);
});
