import React, { useEffect, useState } from 'react';
import {
  X,
  BarChart3,
  Scale,
  FlaskConical,
  Download,
  Play,
  RefreshCw,
  Compass,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '@/Services/api';
import { useSimulationStore } from '@/Store/simulationStore';
import { ConvergenceChart } from '@/Components/Charts/ConvergenceChart';
import type { ConvergencePoint } from '@/Hooks/useSimulation';
import type { ComparisonResponse } from '@/Types/api';
import type {
  ExperimentParameter,
  ExperimentReport,
  GeneralizationReport,
} from '@/Types/experiments';
import type { Algorithm } from '@/Types/training';

export type DetailsTab = 'stats' | 'comparison' | 'experiments';

interface DetailsModalProps {
  open: boolean;
  initialTab?: DetailsTab;
  onClose: () => void;
  algorithm: Algorithm;
  episode: number;
  steps: number;
  score: number;
  epsilon: number;
  statusLabel: string;
  convergence: ConvergencePoint[];
  activeRunId: string | null;
}

const ALGO_LABEL: Record<Algorithm, string> = {
  random: 'Agent aléatoire',
  q_learning: 'Q-Learning',
  sarsa: 'SARSA',
};

const PARAM_PRESETS: Record<ExperimentParameter, { label: string; values: number[] }> = {
  alpha: { label: 'Variation de α', values: [0.1, 0.3, 0.5] },
  gamma: { label: 'Variation de γ', values: [0.5, 0.9, 0.99] },
  epsilon: { label: 'Variation de ε', values: [0.1, 0.3, 0.5] },
  trap_penalty: { label: 'Pénalité pièges', values: [-20, -50, -100] },
  step_reward: { label: 'Récompense pas', values: [-1, -2, -5] },
};

export const DetailsModal: React.FC<DetailsModalProps> = ({
  open,
  initialTab = 'stats',
  onClose,
  algorithm,
  episode,
  steps,
  score,
  epsilon,
  statusLabel,
  convergence,
  activeRunId,
}) => {
  const { maze, hyperparams, rewards } = useSimulationStore();
  const [tab, setTab] = useState<DetailsTab>(initialTab);

  // Comparison state
  const [cmpData, setCmpData] = useState<ComparisonResponse | null>(null);
  const [cmpLoading, setCmpLoading] = useState(false);
  const [trainingBoth, setTrainingBoth] = useState(false);

  // Experiments state
  const [parameter, setParameter] = useState<ExperimentParameter>('alpha');
  const [expEpisodes, setExpEpisodes] = useState(500);
  const [expReport, setExpReport] = useState<ExperimentReport | null>(null);
  const [genReport, setGenReport] = useState<GeneralizationReport | null>(null);
  const [expLoading, setExpLoading] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  const loadComparison = async () => {
    if (!maze) return;
    setCmpLoading(true);
    setError(null);
    try {
      const res = await api.compare(maze.mazeId, 30, hyperparams.maxSteps, hyperparams.seed);
      setCmpData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur comparaison');
    } finally {
      setCmpLoading(false);
    }
  };

  useEffect(() => {
    if (open && tab === 'comparison' && maze && !cmpData) {
      void loadComparison();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab, maze?.mazeId]);

  if (!open) return null;

  const trainBothAndCompare = async () => {
    if (!maze) return;
    setTrainingBoth(true);
    setError(null);
    try {
      for (const algo of ['q_learning', 'sarsa'] as const) {
        const { runId } = await api.startTraining({
          mazeId: maze.mazeId,
          algorithm: algo,
          alpha: hyperparams.alpha,
          gamma: hyperparams.gamma,
          epsilon: hyperparams.epsilon,
          episodes: hyperparams.episodes,
          maxSteps: hyperparams.maxSteps,
          seed: hyperparams.seed,
          rewards,
          epsilonDecay: hyperparams.epsilonDecay,
          epsilonMin: hyperparams.epsilonMin,
          streamSteps: false,
        });
        for (let i = 0; i < 120; i++) {
          const snap = await api.getRun(runId);
          if (snap.status === 'completed' || snap.status === 'stopped' || snap.status === 'error') {
            break;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      }
      await loadComparison();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur entraînement comparatif');
    } finally {
      setTrainingBoth(false);
    }
  };

  const runExperiment = async () => {
    if (!maze) return;
    setExpLoading(true);
    setError(null);
    try {
      const res = await api.runExperiment({
        mazeId: maze.mazeId,
        parameter,
        values: PARAM_PRESETS[parameter].values,
        algorithms: ['q_learning', 'sarsa'],
        seeds: [42, 43, 44],
        episodes: expEpisodes,
        maxSteps: hyperparams.maxSteps,
        baseAlpha: hyperparams.alpha,
        baseGamma: hyperparams.gamma,
        baseEpsilon: hyperparams.epsilon,
        rewards,
      });
      setExpReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur expérimentation');
    } finally {
      setExpLoading(false);
    }
  };

  const runGeneralization = async () => {
    if (!maze) return;
    setGenLoading(true);
    setError(null);
    try {
      const res = await api.runGeneralization({
        mazeId: maze.mazeId,
        algorithm: 'q_learning',
        newMazeSeed: maze.seed + 555,
        alpha: hyperparams.alpha,
        gamma: hyperparams.gamma,
        epsilon: hyperparams.epsilon,
        episodes: expEpisodes,
        maxSteps: hyperparams.maxSteps,
        seed: hyperparams.seed,
        rewards,
      });
      setGenReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur généralisation');
    } finally {
      setGenLoading(false);
    }
  };

  const exportTargetId =
    tab === 'experiments' && expReport ? expReport.experimentId : activeRunId;

  const cmpRows = cmpData
    ? [
        { name: 'Aléatoire', m: cmpData.agents.random },
        { name: 'Q-Learning', m: cmpData.agents.q_learning },
        { name: 'SARSA', m: cmpData.agents.sarsa },
      ]
    : [];

  const expChartSeries = expReport
    ? expReport.values.map((val) => {
        const ql = expReport.results.find((r) => r.value === val && r.algorithm === 'q_learning');
        const sa = expReport.results.find((r) => r.value === val && r.algorithm === 'sarsa');
        return {
          value: String(val),
          qLearning: ql?.successRateMean ?? 0,
          sarsa: sa?.successRateMean ?? 0,
        };
      })
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030b19]/70 p-4 backdrop-blur-xs">
      <div className="gold-panel relative flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl p-5 text-slate-100">
        {/* Corner golden rivets */}
        <span className="pointer-events-none absolute left-2 top-2 h-2 w-2 rounded-full bg-amber-300 shadow" />
        <span className="pointer-events-none absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-300 shadow" />
        <span className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 rounded-full bg-amber-300 shadow" />
        <span className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 rounded-full bg-amber-300 shadow" />

        {/* Modal Header */}
        <div className="relative mb-4 flex items-center justify-center border-b border-sky-400/20 pb-3">
          <h2 className="text-lg font-extrabold tracking-wider text-amber-100 drop-shadow">
            DÉTAILS DE LA SIMULATION
          </h2>
          <button
            onClick={onClose}
            className="btn-navy absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Pill Tabs matching Image 2 */}
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setTab('stats')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'stats' ? 'btn-gold' : 'btn-navy'
            }`}
          >
            <BarChart3 className="h-4 w-4" /> Statistiques
          </button>
          <button
            type="button"
            onClick={() => setTab('comparison')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'comparison' ? 'btn-gold' : 'btn-navy'
            }`}
          >
            <Scale className="h-4 w-4" /> Comparaison
          </button>
          <button
            type="button"
            onClick={() => setTab('experiments')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'experiments' ? 'btn-gold' : 'btn-navy'
            }`}
          >
            <FlaskConical className="h-4 w-4" /> Expérimentations
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-rose-400/50 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
          {tab === 'stats' && (
            <>
              <div className="grid gap-4 md:grid-cols-12">
                {/* Left summary card */}
                <div className="navy-card rounded-xl p-4 md:col-span-7">
                  <div className="grid grid-cols-2 gap-y-2 text-sm">
                    <span className="text-sky-200/80">Algorithme :</span>
                    <span className="font-bold text-white">{ALGO_LABEL[algorithm]}</span>

                    <span className="text-sky-200/80">Épisodes :</span>
                    <span className="font-bold text-white">
                      {episode.toLocaleString('fr-FR')} / {hyperparams.episodes.toLocaleString('fr-FR')}
                    </span>

                    <span className="text-sky-200/80">Déplacements :</span>
                    <span className="font-bold text-cyan-300">
                      {steps} (BFS : {maze?.bfsLength ?? 0})
                    </span>

                    <span className="text-sky-200/80">Récompense :</span>
                    <span
                      className={`font-bold ${
                        score >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {score >= 0 ? `+${score}` : score}
                    </span>

                    <span className="text-sky-200/80">Statut :</span>
                    <span className="font-bold text-emerald-400">{statusLabel}</span>
                  </div>
                </div>

                {/* Right Hyperparameters card */}
                <div className="navy-card rounded-xl p-4 md:col-span-5">
                  <h3 className="mb-2.5 text-center text-sm font-bold text-amber-200">
                    Hyperparamètres
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-sky-200/80">α :</span>
                      <span className="font-bold text-white">{hyperparams.alpha.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-200/80">γ :</span>
                      <span className="font-bold text-white">{hyperparams.gamma.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-200/80">ε :</span>
                      <span className="font-bold text-white">{epsilon.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Convergence curve card */}
              <div className="navy-card rounded-xl p-4">
                <h3 className="mb-2 text-center text-sm font-bold text-sky-100">
                  Convergence — Récompense moyenne glissante (100 épisodes)
                </h3>
                <ConvergenceChart data={convergence} height={195} />
              </div>
            </>
          )}

          {tab === 'comparison' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-sky-200/80">
                  Même labyrinthe ({maze?.width}×{maze?.height}, seed {maze?.seed}) — BFS optimal :{' '}
                  <strong className="text-emerald-300">{maze?.bfsLength ?? 0} pas</strong>
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void loadComparison()}
                    disabled={cmpLoading}
                    className="btn-navy inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Actualiser
                  </button>
                  <button
                    type="button"
                    onClick={() => void trainBothAndCompare()}
                    disabled={trainingBoth}
                    className="btn-gold inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {trainingBoth ? 'Entraînement...' : 'Entraîner Q-Learning & SARSA'}
                  </button>
                </div>
              </div>

              <div className="navy-card overflow-x-auto rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-sky-400/20 text-sky-300 uppercase">
                    <tr>
                      <th className="px-3 py-2.5">Agent</th>
                      <th className="px-3 py-2.5 text-right">Succès (%)</th>
                      <th className="px-3 py-2.5 text-right">Pas réussis</th>
                      <th className="px-3 py-2.5 text-right">Écart BFS</th>
                      <th className="px-3 py-2.5 text-right">Reward moy.</th>
                      <th className="px-3 py-2.5 text-right">Pièges (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-400/15">
                    {cmpRows.map((r) => (
                      <tr key={r.name}>
                        <td className="px-3 py-2.5 font-semibold text-white">{r.name}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-cyan-300">
                          {r.m.successRate.toFixed(1)}%
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {r.m.avgStepsSuccess !== null ? r.m.avgStepsSuccess : 'N/A'}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {r.m.optimalityGap !== null ? `+${r.m.optimalityGap}` : 'N/A'}
                        </td>
                        <td className="px-3 py-2.5 text-right text-emerald-300">
                          {r.m.avgReward}
                        </td>
                        <td className="px-3 py-2.5 text-right text-rose-400">
                          {r.m.trapRate.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {cmpRows.length > 0 && (
                <div className="navy-card rounded-xl p-3">
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={cmpRows.map((r) => ({
                          name: r.name,
                          successRate: r.m.successRate,
                          avgReward: r.m.avgReward,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.14)" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#bae6fd' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#bae6fd' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#071b38',
                            border: '1px solid #38bdf8',
                            borderRadius: 8,
                          }}
                        />
                        <Legend />
                        <Bar dataKey="successRate" name="Succès (%)" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="avgReward" name="Reward moy." fill="#facc15" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'experiments' && (
            <div className="space-y-4">
              <div className="navy-card grid gap-3 rounded-xl p-3.5 md:grid-cols-3 text-xs">
                <label className="space-y-1">
                  <span className="text-sky-200/80">Paramètre étudié</span>
                  <select
                    value={parameter}
                    onChange={(e) => setParameter(e.target.value as ExperimentParameter)}
                    className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-2 text-white"
                  >
                    {(Object.keys(PARAM_PRESETS) as ExperimentParameter[]).map((k) => (
                      <option key={k} value={k}>
                        {PARAM_PRESETS[k].label} ({PARAM_PRESETS[k].values.join(', ')})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-sky-200/80">Épisodes / seed</span>
                  <input
                    type="number"
                    min="50"
                    max="3000"
                    step="100"
                    value={expEpisodes}
                    onChange={(e) => setExpEpisodes(Number(e.target.value))}
                    className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-2 text-white"
                  />
                </label>

                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={() => void runExperiment()}
                    disabled={expLoading}
                    className="btn-gold flex-1 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer"
                  >
                    {expLoading ? 'Calcul...' : 'Lancer campagne'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void runGeneralization()}
                    disabled={genLoading}
                    className="btn-navy inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold cursor-pointer"
                    title="Tests de généralisation A / B / C / D"
                  >
                    <Compass className="h-3.5 w-3.5" /> {genLoading ? '...' : 'Bonus'}
                  </button>
                </div>
              </div>

              {expReport && (
                <div className="navy-card rounded-xl p-3">
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={expChartSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.14)" />
                        <XAxis dataKey="value" tick={{ fontSize: 11, fill: '#bae6fd' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#bae6fd' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#071b38',
                            border: '1px solid #38bdf8',
                            borderRadius: 8,
                          }}
                        />
                        <Legend />
                        <Line type="monotone" dataKey="qLearning" name="Q-Learning (%)" stroke="#22d3ee" strokeWidth={2.5} />
                        <Line type="monotone" dataKey="sarsa" name="SARSA (%)" stroke="#facc15" strokeWidth={2.5} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {genReport && (
                <div className="grid gap-2.5 md:grid-cols-4 text-xs">
                  {(
                    [
                      ['A — In-domain', genReport.tests.A_in_domain],
                      ['B — Zero-shot', genReport.tests.B_zero_shot],
                      ['C — From scratch', genReport.tests.C_from_scratch],
                      ['D — Warm start', genReport.tests.D_warm_start],
                    ] as const
                  ).map(([label, m]) => (
                    <div key={label} className="navy-card rounded-xl p-3 space-y-1">
                      <div className="font-bold text-amber-200">{label}</div>
                      <div>
                        Succès : <strong className="text-cyan-300">{m.successRate}%</strong>
                      </div>
                      <div>
                        Pas : <strong>{m.avgStepsSuccess ?? 'N/A'}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer matching Image 2: FERMER (Gold) + Exporter (Navy) */}
        <div className="mt-4 flex items-center justify-center gap-3 border-t border-sky-400/20 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="btn-gold inline-flex items-center gap-2 rounded-xl px-7 py-2 text-sm font-extrabold tracking-wide cursor-pointer"
          >
            <X className="h-4 w-4" /> FERMER
          </button>
          {exportTargetId ? (
            <a
              href={api.exportUrl(exportTargetId, 'csv')}
              className="btn-navy inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold"
            >
              <Download className="h-4 w-4" /> Exporter
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="btn-navy inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold opacity-50"
              title="Lancez un entraînement ou une expérience pour exporter"
            >
              <Download className="h-4 w-4" /> Exporter
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
