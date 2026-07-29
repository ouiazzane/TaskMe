import { useContext } from "react";
import { Navigate, Outlet } from "react-router-dom";
import AuthContext from "../../context/AuthContext";

const ProtectedRoute = () => {
  const { user, loading } = useContext(AuthContext);

  if (loading) return <div className="p-10 text-center">Chargement...</div>;

  // Ila makanch user, rj3o l Login
  return user ? <Outlet /> : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
