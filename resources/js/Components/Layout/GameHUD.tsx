import React from 'react';
import type { Algorithm } from '@/Types/training';

interface GameHUDProps {
  algorithm: Algorithm;
  steps: number;
  score: number;
  episode: number;
  statusLabel: string;
}

const ALGO_LABEL: Record<Algorithm, string> = {
  random: 'Agent aléatoire',
  q_learning: 'Q-Learning',
  sarsa: 'SARSA',
};

export const GameHUD: React.FC<GameHUDProps> = ({
  algorithm,
  steps,
  score,
  episode,
  statusLabel,
}) => {
  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs shadow-sm backdrop-blur-sm">
        <span className="h-2 w-2 rounded-full bg-cyan-500" />
        <span className="font-semibold text-slate-800">{ALGO_LABEL[algorithm]}</span>
        <span className="text-slate-300">|</span>
        <span className="text-slate-600">{statusLabel}</span>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white/90 px-3.5 py-1.5 text-xs shadow-sm backdrop-blur-sm">
        <div>
          <span className="text-slate-500">Épisode </span>
          <span className="font-semibold text-slate-900">{episode}</span>
        </div>
        <span className="text-slate-300">|</span>
        <div>
          <span className="text-slate-500">Pas </span>
          <span className="font-semibold text-slate-900">{steps}</span>
        </div>
        <span className="text-slate-300">|</span>
        <div>
          <span className="text-slate-500">Score </span>
          <span
            className={`font-semibold ${
              score >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {score >= 0 ? `+${score}` : score}
          </span>
        </div>
      </div>
    </div>
  );
};
