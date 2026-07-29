import { useState, useEffect, useContext } from "react";
// eslint-disable-next-line
import { motion } from "framer-motion";
import { Mail, Lock, ShieldCheck, Eye, EyeOff } from "lucide-react";
import AuthContext from "../../context/AuthContext";
import { useNavigate, Link } from "react-router-dom"; // <--- Zid Link hna
import toast from "react-hot-toast";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    const res = await login(email, password);
    setIsLoading(false);

    if (res.success) {
      if (res.requirePasswordChange) navigate("/change-password");
      else navigate("/dashboard");
    }
  };

  // 1. 🔥 عرض رسالة الطرد (Kick / Désactivation) 🔥
  useEffect(() => {
    // نجبدو الميساج من sessionStorage (لأنه كيبقى وخا الصفحة دارت refresh)
    const msg = sessionStorage.getItem("login_alert");

    if (msg) {
      // Delay صغير باش React يفيق
      setTimeout(() => {
        toast.error(msg, {
          id: "kick-alert", // ID unique باش مايتعاودش
          duration: 8000,
          icon: "🚫",
          style: {
            border: "2px solid #ef4444",
            padding: "16px",
            fontWeight: "bold",
          },
        });
        // نمسحو الميساج باش مايبقاش يطلع ديما
        sessionStorage.removeItem("login_alert");
      }, 500);
    }
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      {/* Partie Gauche */}
      <motion.div
        initial={{ x: -50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="w-full lg:w-1/2 flex items-center justify-center p-8 relative z-10"
      >
        <div className="w-full max-w-md glass-panel p-10 rounded-3xl border border-white/60">
          <div className="text-center mb-10">
            <div className="mx-auto h-14 w-14 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg mb-4">
              <ShieldCheck className="text-white h-8 w-8" />
            </div>
            <h2 className="text-3xl font-bold">TaskMe</h2>
            <p className="text-slate-500 mt-2">Connectez-vous à votre espace</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Input Email */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="email"
                // ⚠️ HNA L-PLAN: pl-12 (padding-left: 3rem) bach tb33ed 3la l-icone
                className="input-hot !pl-12 w-full"
                placeholder="Email professionnel"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {/* Input Password */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                // ⚠️ HNA TANI: pl-12
                className="input-hot !pl-12 !pr-12 w-full"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button" // Darori type="button" bach ma-y-dirch submit l-form
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-indigo-600 transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            {/* Lien Mot de passe oublié (Nouveau) */}
            <div className="flex justify-center">
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-500 transition-colors"
              >
                Mot de passe oublié ?
              </Link>
            </div>

            <button type="submit" className="btn-primary" disabled={isLoading}>
              {isLoading ? "Vérification..." : "Se connecter"}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-xs text-slate-400">
              © 2026 TaskMe System. Accès sécurisé.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Partie Droite (Image) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
        className="hidden lg:block lg:w-1/2 relative bg-slate-900"
      >
        <img
          src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&fit=crop"
          alt="Cover"
          className="h-full w-full object-cover opacity-60 mix-blend-overlay"
        />
        <div className="absolute bottom-20 left-12 text-white z-20">
          <h1 className="text-5xl font-bold mb-2">Gestion Intelligente.</h1>
          <p className="text-indigo-200 text-lg">
            Optimisez vos audits avec l'IA.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
