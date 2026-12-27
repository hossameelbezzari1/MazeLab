import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { ConvergencePoint } from '@/Hooks/useSimulation';

interface ConvergenceChartProps {
  data: ConvergencePoint[];
  height?: number;
}

export const ConvergenceChart: React.FC<ConvergenceChartProps> = ({ data, height = 185 }) => {
  if (!data.length) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-xl border border-sky-400/25 bg-[#061830]/80 text-xs text-sky-200/60"
      >
        Lancez un entraînement pour afficher la courbe de convergence réelle
      </div>
    );
  }

  return (
    <div style={{ height }} className="w-full rounded-xl bg-[#041428]/70 p-2">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 14, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="cyanGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(56, 189, 248, 0.14)" />
          <XAxis dataKey="episode" tick={{ fontSize: 10, fill: '#93c5fd' }} stroke="#38bdf844" />
          <YAxis tick={{ fontSize: 10, fill: '#93c5fd' }} stroke="#38bdf844" />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 10,
              backgroundColor: '#071b38',
              border: '1px solid #38bdf8',
              color: '#f8fafc',
            }}
          />
          <Area
            type="monotone"
            dataKey="rollingReward"
            name="Récompense moyenne"
            stroke="#22d3ee"
            strokeWidth={2.5}
            fill="url(#cyanGlow)"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
