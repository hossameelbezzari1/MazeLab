import React, { useState } from 'react';
import { X, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '@/Services/api';
import { useSimulationStore } from '@/Store/simulationStore';

export const SettingsDrawer: React.FC = () => {
  const {
    maze,
    settingsOpen,
    setSettingsOpen,
    hyperparams,
    setHyperparams,
    rewards,
    setRewards,
    showPathTrail,
    setShowPathTrail,
    showBfsPath,
    setShowBfsPath,
    audioEnabled,
    setAudioEnabled,
    resetDefaults,
  } = useSimulationStore();

  const [resetMsg, setResetMsg] = useState<string | null>(null);

  if (!settingsOpen) return null;

  const handleResetQTables = async () => {
    const confirmed = window.confirm(
      'Réinitialiser les Q-Tables sauvegardées ? Cette action supprimera les modèles entraînés.'
    );
    if (!confirmed) return;
    try {
      const res = await api.resetQTables(maze?.mazeId);
      setResetMsg(`${res.deletedQTables} Q-Table(s) réinitialisée(s).`);
    } catch (err) {
      setResetMsg(err instanceof Error ? err.message : 'Erreur réinitialisation');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#030b19]/70 backdrop-blur-xs">
      <div className="gold-panel relative flex h-full w-full max-w-md flex-col rounded-l-2xl text-slate-100">
        <div className="flex items-center justify-between border-b border-sky-400/20 px-5 py-4">
          <div>
            <h2 className="text-base font-extrabold tracking-wider text-amber-100">PARAMÈTRES</h2>
            <p className="text-xs text-sky-200/70">Hyperparamètres RL, récompenses et affichage</p>
          </div>
          <button
            onClick={() => setSettingsOpen(false)}
            className="btn-navy flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-sm">
          {/* Hyperparameters */}
          <section className="navy-card space-y-3 rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-200">
              Hyperparamètres
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Alpha (α)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0.01"
                  max="1"
                  value={hyperparams.alpha}
                  onChange={(e) =>
                    setHyperparams((p) => ({ ...p, alpha: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Gamma (γ)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={hyperparams.gamma}
                  onChange={(e) =>
                    setHyperparams((p) => ({ ...p, gamma: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Epsilon (ε)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={hyperparams.epsilon}
                  onChange={(e) =>
                    setHyperparams((p) => ({ ...p, epsilon: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Épisodes</span>
                <input
                  type="number"
                  step="100"
                  min="10"
                  max="20000"
                  value={hyperparams.episodes}
                  onChange={(e) =>
                    setHyperparams((p) => ({ ...p, episodes: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Max steps</span>
                <input
                  type="number"
                  step="50"
                  min="20"
                  max="2000"
                  value={hyperparams.maxSteps}
                  onChange={(e) =>
                    setHyperparams((p) => ({ ...p, maxSteps: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Seed</span>
                <input
                  type="number"
                  min="0"
                  value={hyperparams.seed}
                  onChange={(e) =>
                    setHyperparams((p) => ({ ...p, seed: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 pt-1 text-xs text-sky-100">
              <input
                type="checkbox"
                checked={hyperparams.epsilonDecay}
                onChange={(e) =>
                  setHyperparams((p) => ({ ...p, epsilonDecay: e.target.checked }))
                }
              />
              Décroissance linéaire de ε (1.0 → {hyperparams.epsilonMin})
            </label>
          </section>

          {/* Rewards */}
          <section className="navy-card space-y-3 rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-200">
              Récompenses et pénalités
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Pas normal</span>
                <input
                  type="number"
                  step="1"
                  max="0"
                  value={rewards.step}
                  onChange={(e) => setRewards((r) => ({ ...r, step: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Collision mur</span>
                <input
                  type="number"
                  step="1"
                  max="0"
                  value={rewards.wall}
                  onChange={(e) => setRewards((r) => ({ ...r, wall: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Piège</span>
                <input
                  type="number"
                  step="10"
                  max="0"
                  value={rewards.trap}
                  onChange={(e) => setRewards((r) => ({ ...r, trap: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Sortie</span>
                <input
                  type="number"
                  step="10"
                  min="1"
                  value={rewards.goal}
                  onChange={(e) => setRewards((r) => ({ ...r, goal: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
            </div>
          </section>

          {/* Display */}
          <section className="navy-card space-y-2.5 rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-200">
              Affichage & Audio
            </h3>
            <label className="flex items-center justify-between text-xs text-sky-100">
              <span>Afficher le trajet lumineux de l&apos;agent</span>
              <input
                type="checkbox"
                checked={showPathTrail}
                onChange={(e) => setShowPathTrail(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between text-xs text-sky-100">
              <span>Afficher la référence BFS (évaluation)</span>
              <input
                type="checkbox"
                checked={showBfsPath}
                onChange={(e) => setShowBfsPath(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between text-xs text-sky-100">
              <span>Audio (optionnel)</span>
              <input
                type="checkbox"
                checked={audioEnabled}
                onChange={(e) => setAudioEnabled(e.target.checked)}
              />
            </label>
          </section>

          {/* Maintenance */}
          <section className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={resetDefaults}
                className="btn-navy inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Valeurs par défaut
              </button>
              <button
                type="button"
                onClick={handleResetQTables}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/70 bg-rose-700/90 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Réinitialiser Q-Tables
              </button>
            </div>
            {resetMsg && <p className="text-xs text-emerald-300">{resetMsg}</p>}
          </section>
        </div>
      </div>
    </div>
  );
};
