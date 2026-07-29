import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { Toaster } from "react-hot-toast";

// Pages
import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import Dashboard from "./pages/dashboard/Dashboard";
import Layout from "./components/layout/Layout";
import ProtectedRoute from "./components/common/ProtectedRoute";
import Users from "./pages/users/Users";
import ChangePassword from "./pages/auth/ChangePassword";
import Vehicles from "./pages/vehicles/Vehicles";
import Profile from "./pages/profile/Profile";
import Task from "./pages/tasks/Tasks";
import TaskDetails from "./pages/tasks/TaskDetails";
import History from "./pages/history/History";
import Settings from "./pages/settings/Settings";
import Chat from "./pages/chat/Chat";
import { YearProvider } from "./context/YearContext";
import { AppProvider } from "./context/AppContext";

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <AppProvider>
          <YearProvider>
            <Router>
              <Toaster position="top-right" />
              <Routes>
                {/* Routes Publiques */}
                <Route path="/login" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route
                  path="/reset-password/:token"
                  element={<ResetPassword />}
                />
                <Route path="/change-password" element={<ChangePassword />} />
                {/* Routes Protégées (Khass User ykon connecte) */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<Layout />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/users" element={<Users />} />
                    <Route path="/vehicles" element={<Vehicles />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/tasks/" element={<Task />} />
                    <Route path="/tasks/:id" element={<TaskDetails />} />
                    <Route path="/chat" element={<Chat />} />
                    <Route path="/history" element={<History />} />
                    <Route path="/settings" element={<Settings />} />

                    {/* Hna ghadi n-zidu users, tasks... */}
                  </Route>
                </Route>

                {/* Redirection */}
                <Route path="*" element={<Navigate to="/dashboard" />} />
              </Routes>
            </Router>
          </YearProvider>
        </AppProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
