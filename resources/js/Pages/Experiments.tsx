import React, { useEffect, useState } from 'react';
import { FlaskConical, Download, Compass } from 'lucide-react';
import {
  ResponsiveContainer,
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
import { Button } from '@/Components/UI/Button';
import type {
  ExperimentParameter,
  ExperimentReport,
  GeneralizationReport,
} from '@/Types/experiments';

const PARAM_PRESETS: Record<ExperimentParameter, { label: string; values: number[] }> = {
  alpha: { label: 'Variation de α (taux apprentissage)', values: [0.1, 0.3, 0.5] },
  gamma: { label: 'Variation de γ (actualisation)', values: [0.5, 0.9, 0.99] },
  epsilon: { label: 'Variation de ε (exploration)', values: [0.1, 0.3, 0.5] },
  trap_penalty: { label: 'Pénalité des pièges', values: [-20, -50, -100] },
  step_reward: { label: 'Récompense de déplacement', values: [-1, -2, -5] },
};

export const Experiments: React.FC = () => {
  const { maze, setMaze, hyperparams, rewards } = useSimulationStore();
  const [parameter, setParameter] = useState<ExperimentParameter>('alpha');
  const [episodes, setEpisodes] = useState(600);
  const [seedsText, setSeedsText] = useState('42, 43, 44');
  const [report, setReport] = useState<ExperimentReport | null>(null);
  const [genReport, setGenReport] = useState<GeneralizationReport | null>(null);
  const [loadingExp, setLoadingExp] = useState(false);
  const [loadingGen, setLoadingGen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!maze) {
      api
        .createMaze({ difficulty: 'medium', seed: 42 })
        .then(setMaze)
        .catch(() => {});
    }
  }, [maze, setMaze]);

  const handleRunExperiment = async () => {
    if (!maze) return;
    setLoadingExp(true);
    setError(null);
    const seeds = seedsText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));

    try {
      const res = await api.runExperiment({
        mazeId: maze.mazeId,
        parameter,
        values: PARAM_PRESETS[parameter].values,
        algorithms: ['q_learning', 'sarsa'],
        seeds: seeds.length ? seeds : [42, 43, 44],
        episodes,
        maxSteps: hyperparams.maxSteps,
        baseAlpha: hyperparams.alpha,
        baseGamma: hyperparams.gamma,
        baseEpsilon: hyperparams.epsilon,
        rewards,
      });
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur campagne expériences');
    } finally {
      setLoadingExp(false);
    }
  };

  const handleRunGeneralization = async () => {
    if (!maze) return;
    setLoadingGen(true);
    setError(null);
    try {
      const res = await api.runGeneralization({
        mazeId: maze.mazeId,
        algorithm: 'q_learning',
        newMazeSeed: maze.seed + 555,
        alpha: hyperparams.alpha,
        gamma: hyperparams.gamma,
        epsilon: hyperparams.epsilon,
        episodes,
        maxSteps: hyperparams.maxSteps,
        seed: hyperparams.seed,
        rewards,
      });
      setGenReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur généralisation');
    } finally {
      setLoadingGen(false);
    }
  };

  // Build chart series grouped by value
  const chartSeries = report
    ? report.values.map((val) => {
        const ql = report.results.find((r) => r.value === val && r.algorithm === 'q_learning');
        const sa = report.results.find((r) => r.value === val && r.algorithm === 'sarsa');
        return {
          value: String(val),
          qLearningSuccess: ql?.successRateMean ?? 0,
          sarsaSuccess: sa?.successRateMean ?? 0,
          qLearningReward: ql?.avgRewardMean ?? 0,
          sarsaReward: sa?.avgRewardMean ?? 0,
        };
      })
    : [];

  return (
    <div className="space-y-4">
      {/* Experiment launcher */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold text-slate-900">
              Expérimentations scientifiques & hyperparamètres
            </h1>
            <p className="text-xs text-slate-500">
              Variation contrôlée d&apos;un seul paramètre à la fois sur plusieurs seeds
              indépendantes pour Q-Learning et SARSA.
            </p>
          </div>
          {report && (
            <div className="flex gap-2">
              <a
                href={api.exportUrl(report.experimentId, 'csv')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </a>
              <a
                href={api.exportUrl(report.experimentId, 'json')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> Export JSON
              </a>
            </div>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-4 text-sm">
          <label className="space-y-1 md:col-span-2">
            <span className="text-xs font-medium text-slate-600">Paramètre étudié</span>
            <select
              value={parameter}
              onChange={(e) => setParameter(e.target.value as ExperimentParameter)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {(Object.keys(PARAM_PRESETS) as ExperimentParameter[]).map((key) => (
                <option key={key} value={key}>
                  {PARAM_PRESETS[key].label} ({PARAM_PRESETS[key].values.join(', ')})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600">Épisodes / seed</span>
            <input
              type="number"
              min="50"
              max="5000"
              step="100"
              value={episodes}
              onChange={(e) => setEpisodes(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600">Seeds (virgules)</span>
            <input
              type="text"
              value={seedsText}
              onChange={(e) => setSeedsText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={() => void handleRunExperiment()}
            disabled={loadingExp || !maze}
          >
            <FlaskConical className="h-4 w-4" />
            {loadingExp ? 'Exécution en cours...' : 'Lancer la campagne'}
          </Button>
          <Button
            variant="secondary"
            onClick={() => void handleRunGeneralization()}
            disabled={loadingGen || !maze}
          >
            <Compass className="h-4 w-4" />
            {loadingGen ? 'Test en cours...' : 'Tester la généralisation (A / B / C / D)'}
          </Button>
        </div>

        {error && <p className="text-xs text-rose-600">{error}</p>}
      </div>

      {/* Experiment Results */}
      {report && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Taux de réussite moyen (%) selon {report.parameter}
            </h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="value" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="qLearningSuccess"
                    name="Q-Learning (%)"
                    stroke="#0284c7"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="sarsaSuccess"
                    name="SARSA (%)"
                    stroke="#10b981"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Valeur</th>
                  <th className="px-3 py-2.5">Modèle</th>
                  <th className="px-3 py-2.5 text-right">Succès (moy ± σ)</th>
                  <th className="px-3 py-2.5 text-right">Pas réussis</th>
                  <th className="px-3 py-2.5 text-right">Conv. (ép.)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.results.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 font-semibold">{r.value}</td>
                    <td className="px-3 py-2">
                      {r.algorithm === 'q_learning' ? 'Q-Learning' : 'SARSA'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {r.successRateMean}% ± {r.successRateStd}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {r.avgStepsSuccessMean !== null ? r.avgStepsSuccessMean : 'N/A'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {r.convergenceEpisodeMean !== null ? r.convergenceEpisodeMean : 'Non atteint'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Generalization Study Results (Section 7) */}
      {genReport && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Étude de généralisation (Défi bonus) — {genReport.algorithm}
            </h2>
            <p className="text-xs text-slate-500">
              Source : {genReport.sourceMazeId} → Nouveau labyrinthe (seed{' '}
              {genReport.targetMazeSeed}) : {genReport.targetMazeId}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-4 text-xs">
            {(
              [
                ['A — In-domain', genReport.tests.A_in_domain],
                ['B — Zero-shot', genReport.tests.B_zero_shot],
                ['C — From scratch', genReport.tests.C_from_scratch],
                ['D — Warm start', genReport.tests.D_warm_start],
              ] as const
            ).map(([label, metric]) => (
              <div
                key={label}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1"
              >
                <div className="font-semibold text-slate-900">{label}</div>
                <div>
                  Succès : <strong className="text-sky-700">{metric.successRate}%</strong>
                </div>
                <div>
                  Pas réussis :{' '}
                  <strong>{metric.avgStepsSuccess !== null ? metric.avgStepsSuccess : 'N/A'}</strong>
                </div>
                <div>Reward moy. : {metric.avgReward}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
