import { Outlet } from "react-router-dom";
import { useContext } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar"; // <--- Import Jdid
import Footer from "./Footer"; // <--- Import Jdid
import AppContext from "../../context/AppContext";

const Layout = () => {
  const { sidebarOpen } = useContext(AppContext);
  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* 1. Sidebar Fixe à Gauche */}
      <Sidebar />

      {/* 2. Zone Principale (Main Content) */}
      <div
        className={`
         flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out
         ${sidebarOpen ? "ml-72" : "ml-24"} 
         /* ml-24 = 6rem (96px) bach tkhlli blassa l sidebar sghira */
      `}
      >
        {/* Contenu avec Padding */}
        <main className="flex-1 p-8">
          {/* A. Header (Jbnah mn Navbar.jsx) */}
          <Navbar />

          {/* B. Le contenu changeant (Dashboard, Users...) */}
          <Outlet />
        </main>

        {/* C. Footer en bas (Jbnah mn Footer.jsx) */}
        <div className="px-8">
          <Footer />
        </div>
      </div>
    </div>
  );
};

export default Layout;
