import React, { useState, useEffect } from "react";
import { Truck, Package, Users, MapPin, Sparkles } from "lucide-react";
import "../../assets/styles/main.css";

const Loader = ({
  message = "Chargement...",
  type = "default",
  fullScreen = true,
  transparent = false,
  size = "md",
}) => {
  const [activeIcon, setActiveIcon] = useState(0);
  const [progress, setProgress] = useState(0);
  const [dots, setDots] = useState("");

  const icons = [
    { component: <Truck />, label: "Véhicules" },
    { component: <Package />, label: "Colis" },
    { component: <Users />, label: "Équipe" },
    { component: <MapPin />, label: "Localisation" },
  ];

  // Animation des points
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "" : prev + "."));
    }, 300);
    return () => clearInterval(interval);
  }, []);

  // Animation des icônes rotatives
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIcon((prev) => (prev + 1) % icons.length);
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  // Simulation de progression
  useEffect(() => {
    if (type === "progress") {
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 95) {
            clearInterval(interval);
            return 95;
          }
          return prev + Math.random() * 5;
        });
      }, 300);
      return () => clearInterval(interval);
    }
  }, [type]);

  // Tailles de loader
  const sizeClasses = {
    sm: {
      container: "p-6",
      spinner: "w-16 h-16",
      icon: "w-8 h-8",
      message: "text-sm",
    },
    md: {
      container: "p-8",
      spinner: "w-24 h-24",
      icon: "w-12 h-12",
      message: "text-base",
    },
    lg: {
      container: "p-12",
      spinner: "w-32 h-32",
      icon: "w-16 h-16",
      message: "text-lg",
    },
  };

  const sizeConfig = sizeClasses[size];

  // Styles selon le type
  const getLoaderStyles = () => {
    switch (type) {
      case "primary":
        return {
          gradient: "from-purple-600 to-pink-600",
          text: "text-purple-400",
          bg: "bg-purple-500/10",
        };
      case "secondary":
        return {
          gradient: "from-blue-600 to-cyan-600",
          text: "text-blue-400",
          bg: "bg-blue-500/10",
        };
      case "success":
        return {
          gradient: "from-green-600 to-emerald-600",
          text: "text-green-400",
          bg: "bg-green-500/10",
        };
      case "warning":
        return {
          gradient: "from-yellow-600 to-orange-600",
          text: "text-yellow-400",
          bg: "bg-yellow-500/10",
        };
      default:
        return {
          gradient: "from-gray-700 to-gray-900",
          text: "text-gray-400",
          bg: "bg-gray-500/10",
        };
    }
  };

  const styles = getLoaderStyles();

  // Loader principal
  const renderMainLoader = () => (
    <div className={`relative ${sizeConfig.spinner}`}>
      {/* Cercle externe animé */}
      <div
        className={`absolute inset-0 rounded-full border-4 border-transparent border-t-${
          styles.gradient.split(" ")[1].split("-")[1]
        }-500 animate-spin-slow`}
      />

      {/* Cercle interne animé */}
      <div
        className={`absolute inset-2 rounded-full border-4 border-transparent border-b-${
          styles.gradient.split(" ")[0].split("-")[1]
        }-500 animate-spin-slow-reverse`}
      />

      {/* Points rotatifs */}
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className={`absolute w-3 h-3 rounded-full bg-gradient-to-r ${styles.gradient} animate-pulse`}
          style={{
            top: "50%",
            left: "50%",
            transform: `rotate(${i * 45}deg) translate(40px) rotate(-${
              i * 45
            }deg)`,
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}

      {/* Icône centrale */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative z-10">
          <div
            className={`${sizeConfig.icon} bg-gradient-to-r ${styles.gradient} rounded-xl flex items-center justify-center animate-float`}
          >
            <div className="text-white">{icons[activeIcon].component}</div>
          </div>
        </div>
      </div>

      {/* Effet de lueur */}
      <div
        className={`absolute inset-0 bg-gradient-to-r ${styles.gradient} rounded-full blur-xl opacity-30 animate-pulse`}
      />
    </div>
  );

  // Loader de progression
  const renderProgressLoader = () => (
    <div className="w-full max-w-md space-y-6">
      {/* Barre de progression */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className={`text-sm font-medium ${styles.text}`}>
            Chargement des données
          </span>
          <span className={`text-sm font-bold ${styles.text}`}>
            {Math.round(progress)}%
          </span>
        </div>

        <div className="relative h-3 bg-gray-800 rounded-full overflow-hidden">
          <div
            className={`absolute top-0 left-0 h-full bg-gradient-to-r ${styles.gradient} rounded-full transition-all duration-300 ease-out`}
            style={{ width: `${progress}%` }}
          >
            {/* Effet de brillance sur la barre */}
            <div className="absolute top-0 right-0 bottom-0 w-10 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
          </div>

          {/* Marqueurs */}
          <div className="absolute inset-0 flex justify-between px-2">
            {[0, 25, 50, 75, 100].map((marker) => (
              <div key={marker} className="relative">
                <div
                  className={`w-0.5 h-3 ${
                    progress >= marker ? styles.bg : "bg-gray-700"
                  }`}
                />
                <span
                  className={`absolute -top-5 left-1/2 transform -translate-x-1/2 text-xs ${
                    progress >= marker ? styles.text : "text-gray-600"
                  }`}
                >
                  {marker}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Icônes d'activité */}
      <div className="flex justify-center space-x-8">
        {icons.map((icon, index) => (
          <div
            key={index}
            className={`flex flex-col items-center transition-all duration-500 ${
              index === activeIcon
                ? "scale-110 opacity-100"
                : "scale-90 opacity-50"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg ${
                index === activeIcon
                  ? `bg-gradient-to-r ${styles.gradient}`
                  : "bg-gray-700"
              } flex items-center justify-center mb-2`}
            >
              <div
                className={
                  index === activeIcon
                    ? "text-white animate-bounce"
                    : "text-gray-400"
                }
              >
                {icon.component}
              </div>
            </div>
            <span
              className={`text-xs ${
                index === activeIcon ? styles.text : "text-gray-500"
              }`}
            >
              {icon.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );

  // Loader minimaliste
  const renderMinimalLoader = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-center space-x-4">
        <div className="relative">
          <div
            className={`w-12 h-12 border-4 border-transparent border-t-${
              styles.gradient.split(" ")[1].split("-")[1]
            }-500 rounded-full animate-spin`}
          />
          <div className="absolute inset-2 border-4 border-transparent border-b-gray-300 rounded-full animate-spin-reverse" />
        </div>
        <Sparkles className={`w-8 h-8 ${styles.text} animate-pulse`} />
      </div>
    </div>
  );

  // Loader skeleton
  const renderSkeletonLoader = () => (
    <div className="w-full max-w-md space-y-4">
      {/* En-tête skeleton */}
      <div className="flex items-center space-x-4">
        <div className={`w-12 h-12 rounded-lg ${styles.bg} animate-pulse`} />
        <div className="flex-1 space-y-2">
          <div className={`h-4 rounded ${styles.bg} animate-pulse w-3/4`} />
          <div className={`h-3 rounded ${styles.bg} animate-pulse w-1/2`} />
        </div>
      </div>

      {/* Contenu skeleton */}
      <div className="space-y-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="space-y-2">
            <div
              className={`h-4 rounded ${styles.bg} animate-pulse`}
              style={{ animationDelay: `${item * 0.1}s` }}
            />
            <div
              className={`h-3 rounded ${styles.bg} animate-pulse w-5/6`}
              style={{ animationDelay: `${item * 0.1 + 0.05}s` }}
            />
          </div>
        ))}
      </div>

      {/* Barre de progression skeleton */}
      <div className="pt-4">
        <div className={`h-2 rounded-full ${styles.bg} animate-pulse`} />
        <div className="flex justify-between mt-2">
          <div className={`h-3 rounded ${styles.bg} animate-pulse w-16`} />
          <div className={`h-3 rounded ${styles.bg} animate-pulse w-20`} />
        </div>
      </div>
    </div>
  );

  // Sélection du type de loader
  const renderLoaderContent = () => {
    switch (type) {
      case "progress":
        return renderProgressLoader();
      case "minimal":
        return renderMinimalLoader();
      case "skeleton":
        return renderSkeletonLoader();
      default:
        return renderMainLoader();
    }
  };

  const loaderContent = (
    <div
      className={`${sizeConfig.container} ${
        transparent ? "" : styles.bg
      } rounded-2xl shadow-2xl border border-white/10 backdrop-blur-sm`}
    >
      <div className="flex flex-col items-center justify-center space-y-6">
        {renderLoaderContent()}

        {/* Message et statut */}
        <div className="text-center space-y-2">
          <h3 className={`font-semibold ${sizeConfig.message} ${styles.text}`}>
            {message}
            <span className="inline-block w-4">{dots}</span>
          </h3>
          {type !== "minimal" && (
            <p className="text-gray-500 text-sm">
              {type === "progress"
                ? "Préparation des données..."
                : "Veuillez patienter..."}
            </p>
          )}
        </div>

        {/* Stats en temps réel (optionnel) */}
        {type === "default" && (
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className={`p-3 rounded-lg ${styles.bg}`}>
              <div className="text-2xl font-bold text-white animate-count">
                24
              </div>
              <div className="text-xs text-gray-400">Véhicules</div>
            </div>
            <div className={`p-3 rounded-lg ${styles.bg}`}>
              <div className="text-2xl font-bold text-white animate-count">
                156
              </div>
              <div className="text-xs text-gray-400">Tâches</div>
            </div>
            <div className={`p-3 rounded-lg ${styles.bg}`}>
              <div className="text-2xl font-bold text-white animate-count">
                12
              </div>
              <div className="text-xs text-gray-400">En ligne</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-gray-900/95 via-black/95 to-gray-900/95 backdrop-blur-md">
        {/* Arrière-plan animé */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Particules */}
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-gradient-to-r from-purple-500/20 to-pink-500/20"
            />
          ))}

          {/* Formes géométriques */}
          <div className="absolute top-1/4 left-1/4 w-64 h-64 border-2 border-purple-500/20 rounded-full animate-spin-slow" />
          <div className="absolute bottom-1/4 right-1/4 w-48 h-48 border-2 border-blue-500/20 rounded-lg animate-spin-slow-reverse" />
        </div>

        {loaderContent}

        {/* Bouton d'annulation (optionnel) */}
        {type === "progress" && progress < 100 && (
          <button
            onClick={() => window.location.reload()}
            className="absolute bottom-10 px-6 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors duration-300 border border-gray-700 hover:border-gray-600"
          >
            Annuler
          </button>
        )}
      </div>
    );
  }

  return loaderContent;
};

// Styles CSS pour les animations
const LoaderStyles = () => (
  <style>{`
    @keyframes spin-slow {
      0% {
        transform: rotate(0deg);
      }
      100% {
        transform: rotate(360deg);
      }
    }

    @keyframes spin-slow-reverse {
      0% {
        transform: rotate(0deg);
      }
      100% {
        transform: rotate(-360deg);
      }
    }

    @keyframes float {
      0%,
      100% {
        transform: translateY(0) rotate(0deg);
      }
      50% {
        transform: translateY(-20px) rotate(180deg);
      }
    }

    @keyframes pulse {
      0%,
      100% {
        opacity: 1;
      }
      50% {
        opacity: 0.5;
      }
    }

    @keyframes bounce {
      0%,
      100% {
        transform: translateY(0);
      }
      50% {
        transform: translateY(-10px);
      }
    }

    @keyframes shimmer {
      0% {
        transform: translateX(-100%);
      }
      100% {
        transform: translateX(100%);
      }
    }

    @keyframes count {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .animate-spin-slow {
      animation: spin-slow 3s linear infinite;
    }

    .animate-spin-slow-reverse {
      animation: spin-slow-reverse 4s linear infinite;
    }

    .animate-float {
      animation: float 3s ease-in-out infinite;
    }

    .animate-pulse {
      animation: pulse 2s ease-in-out infinite;
    }

    .animate-bounce {
      animation: bounce 1s ease-in-out infinite;
    }

    .animate-shimmer {
      animation: shimmer 2s ease-in-out infinite;
    }

    .animate-count {
      animation: count 0.5s ease-out;
    }
  `}</style>
);

// Composant Loader avec export par défaut
const LoaderWithStyles = (props) => (
  <>
    <Loader {...props} />
    <LoaderStyles />
  </>
);

export default LoaderWithStyles;
