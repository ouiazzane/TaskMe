import { useState } from "react";
import { Link } from "react-router-dom";
// eslint-disable-next-line
import { motion } from "framer-motion";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react";
import api from "../../services/api"; // Import Axios
import toast from "react-hot-toast";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSent, setIsSent] = useState(false); // État bach nbddlo l-affichage

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // ⚠️ APPEL BACKEND (Logique réelle)
      await api.post("/auth/forgot-password", { email });

      // Ila daz bikhir:
      setIsSent(true);
      toast.success("Lien de réinitialisation envoyé !");
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Erreur serveur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-50 p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-md glass-panel p-8 rounded-3xl border border-white/60 relative z-10"
      >
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold">Récupération</h2>
          <p className="text-slate-500 text-sm mt-1">Mot de passe oublié ?</p>
        </div>

        {isSent ? (
          // ECRAN SUCCES
          <div className="text-center space-y-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600 shadow-inner"
            >
              <CheckCircle size={40} />
            </motion.div>
            <div className="space-y-2">
              <h3 className="font-semibold">Email Envoyé !</h3>
              <p className="text-slate-600 text-sm px-4">
                Si un compte existe avec l'adresse <strong>{email}</strong>,
                vous recevrez un lien de réinitialisation dans quelques
                instants.
              </p>
            </div>
            <Link to="/login" className="btn-primary">
              Retour à la connexion
            </Link>
          </div>
        ) : (
          // ECRAN FORMULAIRE
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2 text-center text-sm text-slate-600 mb-6">
              <p>Entrez votre email professionnel.</p>
              <p>Nous vous enverrons un lien sécurisé.</p>
            </div>

            <div className="relative">
              <div className="absolute top-1/2 -translate-y-1/2 left-4 pointer-events-none text-slate-400">
                <Mail className="h-5 w-5" />
              </div>
              <input
                type="email"
                className="input-hot !pl-12 w-full" // !pl-12 ici aussi
                placeholder="Ex: admin@taskme.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                  Envoi...
                </span>
              ) : (
                "Envoyer le lien"
              )}
            </button>

            <div className="text-center pt-2">
              <Link
                to="/login"
                className="text-sm text-slate-500 hover:text-indigo-600 flex items-center justify-center gap-2 transition-colors"
              >
                <ArrowLeft size={16} /> Retour à la connexion
              </Link>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
