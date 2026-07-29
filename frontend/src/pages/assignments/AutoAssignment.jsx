import { useState, useEffect } from 'react';
import { Brain, User, Check, Loader } from 'lucide-react';
import assignmentService from '../../services/assignment.service';
import userService from '../../services/user.service';
import toast from 'react-hot-toast';

const AutoAssignment = ({ taskId }) => {
  const [mode, setMode] = useState('ia'); // 'ia', 'semi', 'manuel'
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // Resultat IA/Semi
  
  // Manuel State
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [justif, setJustif] = useState('');

  useEffect(() => {
    if (mode === 'manuel') {
      userService.getAllUsers().then(setUsers);
    }
  }, [mode]);

  // Lancer IA / Semi
  const runAlgo = async () => {
    setLoading(true);
    setResult(null);
    try {
      const data = mode === 'ia' 
        ? await assignmentService.runAutoIA(taskId)
        : await assignmentService.getSemiAutoSuggestion(taskId);
      setResult(data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Aucun résultat");
    } finally { setLoading(false); }
  };

  // Valider IA / Semi
  const validateAlgo = async () => {
    try {
      await assignmentService.validateAssignment({
        taskId,
        userId: result.candidat._id, // Ou candidats[0]._id si tableau
        mode: mode === 'ia' ? 'IA' : 'Semi-Auto',
        rapport: result.rapport,
        justificatif_coordinateur: "Validé."
      });
      toast.success("Affecté !");
    } catch { toast.error("Erreur validation"); }
  };

  // Valider Manuel
  const validateManuel = async (e) => {
    e.preventDefault();
    try {
      await assignmentService.assignManually({
        taskId,
        userId: selectedUser,
        justificatif: justif
      });
      toast.success("Affectation manuelle réussie");
    } catch { toast.error("Erreur"); }
  };

  return (
    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 mt-6">
      <h3 className="font-bold mb-4">Affectation de la mission</h3>
      
      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button onClick={() => setMode('ia')} className={`px-4 py-2 rounded-lg text-sm font-bold ${mode === 'ia' ? 'bg-indigo-600 text-white' : 'bg-white'}`}>IA Auto</button>
        <button onClick={() => setMode('semi')} className={`px-4 py-2 rounded-lg text-sm font-bold ${mode === 'semi' ? 'bg-indigo-600 text-white' : 'bg-white'}`}>Semi-Auto</button>
        <button onClick={() => setMode('manuel')} className={`px-4 py-2 rounded-lg text-sm font-bold ${mode === 'manuel' ? 'bg-indigo-600 text-white' : 'bg-white'}`}>Manuel</button>
      </div>

      {/* Contenu IA / Semi */}
      {(mode === 'ia' || mode === 'semi') && (
        <div className="text-center">
          {!result ? (
            <button onClick={runAlgo} disabled={loading} className="btn-primary mx-auto">
              {loading ? "Analyse en cours..." : `Lancer ${mode.toUpperCase()}`}
            </button>
          ) : (
            <div className="bg-white p-4 rounded-xl border border-green-200 text-left">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-green-100 p-2 rounded-full text-green-700"><User size={20}/></div>
                <div>
                  <p className="font-bold text-slate-800">{result.candidat.nom}</p>
                  <p className="text-xs text-slate-500">Recommandé</p>
                </div>
              </div>
              <p className="text-xs font-mono bg-slate-100 p-2 rounded mb-4 whitespace-pre-line">{result.rapport}</p>
              <div className="flex gap-2">
                <button onClick={() => setResult(null)} className="flex-1 py-2 border rounded-lg">Annuler</button>
                <button onClick={validateAlgo} className="flex-1 py-2 bg-green-600 text-white rounded-lg">Valider</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Contenu Manuel */}
      {mode === 'manuel' && (
        <form onSubmit={validateManuel} className="space-y-4">
          <select className="input-hot w-full" value={selectedUser} onChange={e => setSelectedUser(e.target.value)} required>
            <option value="">Choisir un auditeur</option>
            {users.filter(u => u.role === 'Auditeur').map(u => (
              <option key={u._id} value={u._id}>{u.nom}</option>
            ))}
          </select>
          <textarea className="input-hot w-full" placeholder="Justificatif d'urgence..." value={justif} onChange={e => setJustif(e.target.value)} required />
          <button type="submit" className="btn-primary w-full">Affecter Manuellement</button>
        </form>
      )}

    </div>
  );
};

export default AutoAssignment;