import React from "react";
import { AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
      <div className="text-center p-8 rounded-2xl bg-white/5">
        <div className="mx-auto w-16 h-16 flex items-center justify-center rounded-full bg-red-500/20 mb-4">
          <AlertCircle className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Page non trouvée</h2>
        <p className="text-gray-400 mb-4">La page demandée est introuvable.</p>
        <Link
          to="/"
          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 rounded-md text-white"
        >
          Retour à l'accueil
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
