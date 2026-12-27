import React, { useEffect, useState } from 'react';
import { RefreshCw, Play } from 'lucide-react';
import { api } from '@/Services/api';
import { useSimulationStore } from '@/Store/simulationStore';
import { ComparisonChart } from '@/Components/Charts/ComparisonChart';
import { Button } from '@/Components/UI/Button';
import type { ComparisonResponse } from '@/Types/api';

export const Comparison: React.FC = () => {
  const { maze, setMaze, hyperparams, rewards } = useSimulationStore();
  const [data, setData] = useState<ComparisonResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [trainingBoth, setTrainingBoth] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!maze) {
      api
        .createMaze({ difficulty: 'medium', seed: 42 })
        .then(setMaze)
        .catch(() => {});
    }
  }, [maze, setMaze]);

  const runComparison = async () => {
    if (!maze) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.compare(maze.mazeId, 30, hyperparams.maxSteps, hyperparams.seed);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur comparaison');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (maze) {
      void runComparison();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maze?.mazeId]);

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
        // Poll until complete
        for (let i = 0; i < 120; i++) {
          const snap = await api.getRun(runId);
          if (snap.status === 'completed' || snap.status === 'stopped' || snap.status === 'error') {
            break;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      }
      await runComparison();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur entraînement comparatif');
    } finally {
      setTrainingBoth(false);
    }
  };

  const rows = data
    ? [
        { key: 'random', label: 'Agent aléatoire (baseline)', m: data.agents.random },
        { key: 'q_learning', label: 'Q-Learning (off-policy)', m: data.agents.q_learning },
        { key: 'sarsa', label: 'SARSA (on-policy)', m: data.agents.sarsa },
      ]
    : [];

  const chartData = rows.map((r) => ({
    name: r.key === 'random' ? 'Aléatoire' : r.key === 'q_learning' ? 'Q-Learning' : 'SARSA',
    successRate: r.m.successRate,
    avgStepsSuccess: r.m.avgStepsSuccess ?? 0,
    avgReward: r.m.avgReward,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h1 className="text-base font-semibold text-slate-900">
            Comparaison des agents — Random vs Q-Learning vs SARSA
          </h1>
          <p className="text-xs text-slate-500">
            Même labyrinthe ({maze?.width}×{maze?.height}, seed {maze?.seed}), même protocole
            d&apos;évaluation (ε = 0). Référence BFS optimale :{' '}
            <strong>{data?.bfsLength ?? maze?.bfsLength ?? 0} pas</strong> (évaluation uniquement).
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void runComparison()} disabled={loading}>
            <RefreshCw className="h-4 w-4" /> Actualiser
          </Button>
          <Button
            variant="primary"
            onClick={() => void trainBothAndCompare()}
            disabled={trainingBoth || !maze}
          >
            <Play className="h-4 w-4" />
            {trainingBoth ? 'Entraînement en cours...' : 'Entraîner Q-Learning & SARSA'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Metrics table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Agent</th>
              <th className="px-4 py-3 text-right">Succès (%)</th>
              <th className="px-4 py-3 text-right">Pas moyens réussis</th>
              <th className="px-4 py-3 text-right">Écart BFS</th>
              <th className="px-4 py-3 text-right">Reward moyen</th>
              <th className="px-4 py-3 text-right">Pièges (%)</th>
              <th className="px-4 py-3 text-right">Troncature (%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.key} className="hover:bg-slate-50/60">
                <td className="px-4 py-3 font-medium text-slate-900">{r.label}</td>
                <td className="px-4 py-3 text-right font-semibold text-sky-700">
                  {r.m.successRate.toFixed(1)}%
                </td>
                <td className="px-4 py-3 text-right">
                  {r.m.avgStepsSuccess !== null ? r.m.avgStepsSuccess : 'N/A'}
                </td>
                <td className="px-4 py-3 text-right">
                  {r.m.optimalityGap !== null ? `+${r.m.optimalityGap}` : 'N/A'}
                </td>
                <td className="px-4 py-3 text-right font-medium">{r.m.avgReward}</td>
                <td className="px-4 py-3 text-right text-rose-600">{r.m.trapRate.toFixed(1)}%</td>
                <td className="px-4 py-3 text-right text-slate-500">
                  {r.m.truncationRate.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {chartData.length > 0 && <ComparisonChart data={chartData} />}
    </div>
  );
};
