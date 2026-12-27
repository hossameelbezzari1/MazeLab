import React from 'react';
import type { Algorithm } from '@/Types/training';

interface AlgorithmSelectorProps {
  value: Algorithm;
  onChange: (algo: Algorithm) => void;
  disabled?: boolean;
}

const OPTIONS: Array<{ id: Algorithm; label: string; desc: string }> = [
  { id: 'random', label: 'Aléatoire', desc: 'Baseline sans apprentissage' },
  { id: 'q_learning', label: 'Q-Learning', desc: 'Off-policy TD' },
  { id: 'sarsa', label: 'SARSA', desc: 'On-policy TD' },
];

export const AlgorithmSelector: React.FC<AlgorithmSelectorProps> = ({
  value,
  onChange,
  disabled,
}) => {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          disabled={disabled}
          onClick={() => onChange(opt.id)}
          className={`rounded-xl border px-2.5 py-2 text-left transition-colors cursor-pointer disabled:opacity-50 ${
            value === opt.id
              ? 'border-sky-500 bg-sky-50 text-sky-900 shadow-xs'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="text-xs font-semibold">{opt.label}</div>
          <div className="text-[10px] text-slate-500">{opt.desc}</div>
        </button>
      ))}
    </div>
  );
};
