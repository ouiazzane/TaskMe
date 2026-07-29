import { useState, useEffect } from "react";
import { Brain, User, Check, Loader2, AlertCircle } from "lucide-react";
import assignmentService from "../../services/assignment.service";
import userService from "../../services/user.service";
import toast from "react-hot-toast";

const AutoAssignment = ({ taskId, currentAssigned = [] }) => {
  const [mode, setMode] = useState("ia");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  // Selection IA/Semi
  const [selectedUsers, setSelectedUsers] = useState([]);

  // Manuel
  const [allAuditors, setAllAuditors] = useState([]); // Tous les auditeurs actifs
  const [availableAuditors, setAvailableAuditors] = useState([]); // Ceux qui ne sont PAS dans la tâche
  const [justif, setJustif] = useState("");
  // Charger users pour Manuel
  useEffect(() => {
    if (mode === "manuel") {
      const loadUsers = async () => {
        try {
          const data = await userService.getAllUsers();
          // On garde les auditeurs actifs et valides
          const clean = data.filter(
            (u) =>
              u.role === "Auditeur" &&
              u.isActive === true &&
              u.mustChangePassword === false
          );
          setAllAuditors(clean);
        } catch (err) {
          console.error(err);
        }
      };
      loadUsers();
    }
  }, [mode]);

  useEffect(() => {
    if (mode === "manuel") {
      const filtered = allAuditors.filter(
        (u) =>
          // On garde seulement ceux qui ne sont PAS dans currentAssigned
          !currentAssigned.some((assigned) => assigned._id === u._id)
      );
      setAvailableAuditors(filtered);
    }
  }, [allAuditors, currentAssigned, mode]); // <--- Se met à jour si l'équipe change (via Remove)

  // Lancer IA / Semi
  const runAlgo = async () => {
    setLoading(true);
    setResult(null);
    setSelectedUsers([]);
    try {
      const data =
        mode === "ia"
          ? await assignmentService.runAutoIA(taskId)
          : await assignmentService.getSemiAutoSuggestion(taskId);
      setResult(data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur analyse");
    } finally {
      setLoading(false);
    }
  };

  // Checkbox handler
  const toggleUser = (userId) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  // Valider IA / Semi
  const validateAlgo = async () => {
    if (selectedUsers.length === 0)
      return toast.error("Sélectionnez au moins un auditeur");
    try {
      await assignmentService.validateAssignment({
        taskId,
        userId: selectedUsers,
        mode: mode === "ia" ? "IA" : "Semi-Auto",
        rapport: result?.rapport,
        justificatif_coordinateur: "Validé par Admin.",
      });
      toast.success("Affectation réussie !");
      setResult(null);
      setSelectedUsers([]);
    } catch {
      toast.error("Erreur validation");
    }
  };

  // Valider Manuel
  const validateManuel = async (e) => {
    e.preventDefault();
    if (selectedUsers.length === 0)
      return toast.error("Sélectionnez un auditeur");
    try {
      await assignmentService.assignManually({
        taskId,
        userId: selectedUsers,
        justificatif: justif,
      });
      toast.success("Affecté !");
      setSelectedUsers([]);
      setJustif("");
      // Pas besoin de refresh manuel, le prop currentAssigned va changer via Socket dans le parent
    } catch {
      toast.error("Erreur");
    }
  };

  return (
    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 mt-6 animate-fade-in">
      <h3 className="font-bold mb-4 text-slate-700 flex items-center gap-2">
        <Brain size={20} className="text-indigo-500" /> Assistant d'Affectation
      </h3>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 bg-white p-1 rounded-xl border border-slate-100 w-fit">
        {["ia", "semi", "manuel"].map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setResult(null);
              setSelectedUsers([]);
            }}
            className={`px-4 py-2 rounded-lg text-sm font-bold capitalize transition ${
              mode === m
                ? "bg-indigo-600 text-white shadow-md"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            {m === "ia" ? "Automatisé (IA)" : m}
          </button>
        ))}
      </div>

      {/* --- IA & SEMI-AUTO --- */}
      {(mode === "ia" || mode === "semi") && (
        <div>
          {!result ? (
            <div className="text-center py-8">
              <button
                onClick={runAlgo}
                disabled={loading}
                className="btn-primary mx-auto w-auto px-8"
              >
                {loading ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  "Lancer l'analyse"
                )}
              </button>
              <p className="text-xs text-slate-400 mt-2">
                L'algorithme va analyser tous les profils.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Rapport */}
              <div className="bg-white p-4 rounded-xl border border-indigo-100 text-xs font-mono text-slate-600 whitespace-pre-line shadow-sm">
                {result.rapport}
              </div>

              {/* Liste Candidats (Checkbox) */}
              <div className="space-y-2">
                <p className="text-sm font-bold text-slate-700">
                  Candidats suggérés :
                </p>
                {result.candidats && result.candidats.length > 0 ? (
                  result.candidats.map((u) => (
                    <label
                      key={u._id}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                        selectedUsers.includes(u._id)
                          ? "bg-indigo-50 border-indigo-500"
                          : "bg-white border-slate-200 hover:border-indigo-300"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedUsers.includes(u._id)}
                          onChange={() => toggleUser(u._id)}
                          className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
                        />
                        <div>
                          {/* ⚠️ PROTECTION HNA: u && u.nom */}
                          <p className="font-bold text-slate-800">
                            {u?.nom || "Inconnu"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {u?.specialite || "Généraliste"}
                          </p>
                        </div>
                      </div>

                      {/* Badge */}
                      {result.mode === "IA" && u.points && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                          {u.points} pts
                        </span>
                      )}
                    </label>
                  ))
                ) : (
                  <div className="text-center p-4 text-slate-400 bg-white rounded-xl border border-dashed">
                    <AlertCircle className="mx-auto mb-2 opacity-50" />
                    Aucun candidat trouvé.
                  </div>
                )}
              </div>

              {/* Actions */}
              {result.candidats && result.candidats.length > 0 && (
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setResult(null)}
                    className="px-4 py-2 border rounded-lg hover:bg-slate-50"
                  >
                    Retour
                  </button>
                  <button
                    onClick={validateAlgo}
                    disabled={loading}
                    className="flex-1 btn-primary bg-green-600 hover:bg-green-700"
                  >
                    Valider la sélection ({selectedUsers.length})
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* --- MANUEL --- */}
      {mode === "manuel" && (
        <form onSubmit={validateManuel} className="space-y-4">
          <div className="space-y-2 max-h-60 overflow-y-auto bg-white p-2 rounded-xl border border-slate-200">
            {/* ⚠️ On utilise availableAuditors qui est filtré dynamiquement */}
            {availableAuditors.length > 0 ? (
              availableAuditors.map((u) => (
                <label
                  key={u._id}
                  className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedUsers.includes(u._id)}
                    onChange={() => toggleUser(u._id)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-sm text-slate-700">{u.nom}</span>
                </label>
              ))
            ) : (
              <p className="text-center text-sm text-slate-400 py-4">
                Aucun auditeur n'est disponible pour cette tâche.
              </p>
            )}
          </div>
          <textarea
            className="input-hot w-full min-h-[80px]"
            placeholder="Justificatif..."
            value={justif}
            onChange={(e) => setJustif(e.target.value)}
            required
          />
          <button
            type="submit"
            disabled={loading || selectedUsers.length === 0}
            className="btn-primary w-full"
          >
            Affecter Manuellement
          </button>
        </form>
      )}
    </div>
  );
};

export default AutoAssignment;
