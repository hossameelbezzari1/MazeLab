import React from 'react';
import type { EvaluationResult } from '@/Types/training';

interface TelemetryPanelProps {
  episode: number;
  totalEpisodes: number;
  steps: number;
  score: number;
  epsilon: number;
  bfsLength: number;
  evaluation: EvaluationResult | null;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({
  episode,
  totalEpisodes,
  steps,
  score,
  epsilon,
  bfsLength,
  evaluation,
}) => {
  return (
    <div className="grid grid-cols-2 gap-2 text-xs">
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
        <div className="text-slate-500">Épisodes</div>
        <div className="mt-0.5 text-sm font-semibold text-slate-900">
          {episode} / {totalEpisodes}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
        <div className="text-slate-500">Epsilon (ε)</div>
        <div className="mt-0.5 text-sm font-semibold text-slate-900">{epsilon.toFixed(2)}</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
        <div className="text-slate-500">Pas / BFS optimal</div>
        <div className="mt-0.5 text-sm font-semibold text-slate-900">
          {steps} / {bfsLength}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
        <div className="text-slate-500">Récompense</div>
        <div
          className={`mt-0.5 text-sm font-semibold ${
            score >= 0 ? 'text-emerald-600' : 'text-rose-600'
          }`}
        >
          {score >= 0 ? `+${score}` : score}
        </div>
      </div>

      {evaluation && (
        <div className="col-span-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5">
          <div className="flex items-center justify-between">
            <span className="font-medium text-emerald-900">Dernière évaluation (ε = 0)</span>
            <span className="font-bold text-emerald-700">{evaluation.successRate}% succès</span>
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-emerald-800">
            <span>
              Pas réussis :{' '}
              {evaluation.avgStepsSuccess !== null ? evaluation.avgStepsSuccess : 'N/A'}
            </span>
            <span>Reward moy. : {evaluation.avgReward}</span>
          </div>
        </div>
      )}
    </div>
  );
};
