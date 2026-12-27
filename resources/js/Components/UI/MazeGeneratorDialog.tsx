import React, { useState } from 'react';
import { X, Shuffle, CheckCircle2 } from 'lucide-react';
import { api } from '@/Services/api';
import { useSimulationStore } from '@/Store/simulationStore';
import type { Difficulty, MazeData } from '@/Types/maze';

const PRESETS: Record<Exclude<Difficulty, 'custom'>, { size: number; traps: number; label: string }> = {
  easy: { size: 8, traps: 3, label: 'Facile (8×8, 3 pièges)' },
  medium: { size: 10, traps: 5, label: 'Moyenne (10×10, 5 pièges)' },
  hard: { size: 12, traps: 8, label: 'Difficile (12×12, 8 pièges)' },
};

export const MazeGeneratorDialog: React.FC = () => {
  const { mazeDialogOpen, setMazeDialogOpen, setMaze } = useSimulationStore();
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [height, setHeight] = useState(10);
  const [width, setWidth] = useState(10);
  const [numTraps, setNumTraps] = useState(5);
  const [seed, setSeed] = useState(42);
  const [preview, setPreview] = useState<MazeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!mazeDialogOpen) return null;

  const handleSelectDifficulty = (diff: Difficulty) => {
    setDifficulty(diff);
    if (diff !== 'custom') {
      setHeight(PRESETS[diff].size);
      setWidth(PRESETS[diff].size);
      setNumTraps(PRESETS[diff].traps);
    }
  };

  const handleGenerate = async (applyImmediately: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const generated = await api.createMaze({
        difficulty,
        height,
        width,
        numTraps,
        seed,
      });
      setPreview(generated);
      if (applyImmediately) {
        setMaze(generated);
        setMazeDialogOpen(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur génération');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030b19]/75 p-4 backdrop-blur-xs">
      <div className="gold-panel relative w-full max-w-2xl rounded-2xl p-5 text-slate-100">
        <span className="pointer-events-none absolute left-2 top-2 h-2 w-2 rounded-full bg-amber-300" />
        <span className="pointer-events-none absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-300" />
        <span className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 rounded-full bg-amber-300" />
        <span className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 rounded-full bg-amber-300" />

        <div className="relative mb-4 flex items-center justify-center border-b border-sky-400/20 pb-3">
          <div className="text-center">
            <h2 className="text-base font-extrabold tracking-wider text-amber-100">
              NOUVEAU LABYRINTHE
            </h2>
            <p className="text-xs text-sky-200/70">
              Génération procédurale Randomized DFS avec validation BFS
            </p>
          </div>
          <button
            onClick={() => setMazeDialogOpen(false)}
            className="btn-navy absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-4 text-sm">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-sky-200">Difficulté</span>
              <div className="grid grid-cols-2 gap-2">
                {(['easy', 'medium', 'hard', 'custom'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleSelectDifficulty(d)}
                    className={`rounded-xl px-2.5 py-2 text-left text-xs font-bold cursor-pointer ${
                      difficulty === d ? 'btn-gold' : 'btn-navy'
                    }`}
                  >
                    {d === 'custom' ? 'Personnalisé' : PRESETS[d].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Lignes (4–25)</span>
                <input
                  type="number"
                  min="4"
                  max="25"
                  value={height}
                  onChange={(e) => {
                    setDifficulty('custom');
                    setHeight(Number(e.target.value));
                  }}
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Colonnes (4–25)</span>
                <input
                  type="number"
                  min="4"
                  max="25"
                  value={width}
                  onChange={(e) => {
                    setDifficulty('custom');
                    setWidth(Number(e.target.value));
                  }}
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-sky-200/80">Pièges (0–50)</span>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={numTraps}
                  onChange={(e) => {
                    setDifficulty('custom');
                    setNumTraps(Number(e.target.value));
                  }}
                  className="w-full rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
              </label>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-sky-200/80">Seed reproductible</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value))}
                  className="flex-1 rounded-lg border border-sky-400/30 bg-[#071b38] px-2.5 py-1.5 text-white"
                />
                <button
                  type="button"
                  onClick={() => setSeed(Math.floor(Math.random() * 100000))}
                  className="btn-navy inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5" /> Aléatoire
                </button>
              </div>
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleGenerate(false)}
                disabled={loading}
                className="btn-navy rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Aperçu 2D
              </button>
              <button
                type="button"
                onClick={() => handleGenerate(true)}
                disabled={loading}
                className="btn-gold flex-1 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
              >
                {loading ? 'Génération...' : 'Générer et appliquer'}
              </button>
            </div>
          </div>

          <div className="navy-card flex flex-col items-center justify-center rounded-xl p-4">
            {preview ? (
              <div className="space-y-2 text-center">
                <svg
                  viewBox={`0 0 ${preview.width * 20} ${preview.height * 20}`}
                  className="mx-auto h-52 w-52 rounded-lg bg-[#b8d9f8] p-1 shadow-inner"
                >
                  {preview.traps.map((t, i) => (
                    <rect
                      key={`t-${i}`}
                      x={t.col * 20 + 3}
                      y={t.row * 20 + 3}
                      width={14}
                      height={14}
                      rx={3}
                      fill="#ef4444"
                    />
                  ))}
                  <rect
                    x={preview.start.col * 20 + 3}
                    y={preview.start.row * 20 + 3}
                    width={14}
                    height={14}
                    rx={3}
                    fill="#06b6d4"
                  />
                  <rect
                    x={preview.goal.col * 20 + 3}
                    y={preview.goal.row * 20 + 3}
                    width={14}
                    height={14}
                    rx={3}
                    fill="#22c55e"
                  />
                  {preview.walls.map((row, r) =>
                    row.map((cell, c) => {
                      const x = c * 20;
                      const y = r * 20;
                      return (
                        <g key={`${r}-${c}`} stroke="#0f172a" strokeWidth={2}>
                          {cell[0] && <line x1={x} y1={y} x2={x + 20} y2={y} />}
                          {cell[1] && <line x1={x + 20} y1={y} x2={x + 20} y2={y + 20} />}
                          {cell[2] && <line x1={x} y1={y + 20} x2={x + 20} y2={y + 20} />}
                          {cell[3] && <line x1={x} y1={y} x2={x} y2={y + 20} />}
                        </g>
                      );
                    })
                  )}
                </svg>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Solvable — BFS optimal : {preview.bfsLength} pas
                </div>
              </div>
            ) : (
              <p className="text-center text-xs text-sky-200/70">
                Cliquez sur <strong className="text-white">Aperçu 2D</strong> pour prévisualiser la
                grille et vérifier la solvabilité.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
