import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  GitBranch,
  RefreshCw,
  Box,
  Settings,
  Info,
  Eye,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { api } from '@/Services/api';
import { useSimulationStore } from '@/Store/simulationStore';
import { useSimulation } from '@/Hooks/useSimulation';
import { MazeScene } from '@/Components/Maze/MazeScene';
import { DetailsModal, type DetailsTab } from '@/Components/Simulation/DetailsModal';
import type { PlaybackSpeed, SimulationMode } from '@/Types/simulation';

interface SimulationProps {
  initialDetailsTab?: DetailsTab;
  openDetailsOnMount?: boolean;
}

const SPEEDS: PlaybackSpeed[] = [0.5, 1, 2, 4];

export const Simulation: React.FC<SimulationProps> = ({
  initialDetailsTab = 'stats',
  openDetailsOnMount = false,
}) => {
  const {
    maze,
    setMaze,
    algorithm,
    setAlgorithm,
    mode,
    setMode,
    playbackSpeed,
    setPlaybackSpeed,
    cameraView,
    setCameraView,
    showPathTrail,
    showBfsPath,
    setMazeDialogOpen,
    setSettingsOpen,
  } = useSimulationStore();

  const [resetCameraSignal, setResetCameraSignal] = useState(0);
  const [initError, setInitError] = useState<string | null>(null);
  const [changingMap, setChangingMap] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(openDetailsOnMount);
  const [detailsTab, setDetailsTab] = useState<DetailsTab>(initialDetailsTab);

  const sim = useSimulation();

  const handleQuickMapChange = async (size?: number) => {
    setChangingMap(true);
    setInitError(null);
    const targetSize = size ?? maze?.width ?? 10;
    const trapsBySize = Math.max(2, Math.round((targetSize * targetSize) / 20));
    const randomSeed = Math.floor(Math.random() * 100000);
    const diff =
      targetSize === 8
        ? 'easy'
        : targetSize === 10
          ? 'medium'
          : targetSize === 12
            ? 'hard'
            : 'custom';
    try {
      const nextMaze = await api.createMaze({
        difficulty: diff,
        height: targetSize,
        width: targetSize,
        numTraps: trapsBySize,
        seed: randomSeed,
      });
      setMaze(nextMaze);
    } catch (err) {
      setInitError(err instanceof Error ? err.message : 'Erreur changement de carte');
    } finally {
      setChangingMap(false);
    }
  };

  useEffect(() => {
    if (openDetailsOnMount) {
      setDetailsTab(initialDetailsTab);
      setDetailsOpen(true);
    }
  }, [openDetailsOnMount, initialDetailsTab]);

  // Auto-generate a default 10x10 medium maze on first load
  useEffect(() => {
    if (maze) return;
    let active = true;
    api
      .createMaze({ difficulty: 'medium', seed: 42 })
      .then((created) => {
        if (active) {
          setMaze(created);
          setInitError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setInitError(
            err instanceof Error
              ? err.message
              : 'Impossible de contacter le backend FastAPI (http://127.0.0.1:8000).'
          );
        }
      });
    return () => {
      active = false;
    };
  }, [maze, setMaze]);

  const isRunning = sim.isTraining || sim.isReplaying;

  const handlePlayButton = () => {
    if (!isRunning) {
      void sim.runAction();
    } else if (sim.isPaused) {
      void sim.resumeAction();
    } else {
      void sim.pauseAction();
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Full-viewport 3D Isometric Maze */}
      <div className="absolute inset-0 z-0">
        <MazeScene
          maze={maze}
          agentPos={sim.agentPos}
          visitedPath={sim.visitedPath}
          cameraView={cameraView}
          resetCameraSignal={resetCameraSignal}
          showPathTrail={showPathTrail}
          showBfsPath={showBfsPath}
        />
      </div>

      {/* TOP-LEFT: MAZELAB RL EDITION Game Emblem */}
      <div className="pointer-events-none absolute left-6 top-4 z-20 flex flex-col items-center">
        <h1 className="mazelab-title text-4xl font-black tracking-wider sm:text-[42px] leading-none">
          MAZELAB
        </h1>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="h-1 w-6 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-amber-200" />
          <span className="rounded-md border border-amber-300/80 bg-gradient-to-b from-[#13386b] to-[#081d3d] px-3 py-0.5 text-[11px] font-extrabold tracking-[0.2em] text-amber-200 shadow-lg">
            RL EDITION
          </span>
          <span className="h-1 w-6 rounded-full bg-gradient-to-l from-transparent via-amber-400 to-amber-200" />
        </div>
      </div>

      {/* TOP-CENTER: Slim Mode + Speed + Camera Controls Pill */}
      <div className="absolute left-1/2 top-4 z-20 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-sky-400/35 bg-[#081d3d]/85 px-3 py-1.5 text-xs shadow-xl backdrop-blur-md md:flex">
        <div className="flex items-center gap-1">
          {(
            [
              ['before', 'Avant (Aléatoire)'],
              ['training', 'Entraînement'],
              ['after', 'Après'],
            ] as Array<[SimulationMode, string]>
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              disabled={sim.isTraining}
              onClick={() => {
                setMode(m);
                if (m === 'before') setAlgorithm('random');
                else if (algorithm === 'random') setAlgorithm('q_learning');
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                mode === m
                  ? 'bg-cyan-500/30 text-cyan-200 border border-cyan-400/60'
                  : 'text-sky-200/75 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <span className="h-4 w-px bg-sky-400/25" />

        <div className="flex items-center gap-0.5">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setPlaybackSpeed(s)}
              className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                playbackSpeed === s
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-sky-200/75 hover:text-white'
              }`}
            >
              ×{s}
            </button>
          ))}
        </div>

        <span className="h-4 w-px bg-sky-400/25" />

        {/* Quick Map Size + Instant Change Map */}
        <div className="flex items-center gap-1">
          <select
            aria-label="Taille du labyrinthe"
            disabled={sim.isTraining || changingMap}
            value={
              maze && [6, 8, 10, 12, 15].includes(maze.width) && maze.width === maze.height
                ? String(maze.width)
                : 'custom'
            }
            onChange={(e) => {
              if (e.target.value === 'custom') {
                setMazeDialogOpen(true);
              } else {
                void handleQuickMapChange(Number(e.target.value));
              }
            }}
            className="rounded-md border border-sky-400/35 bg-[#071b38] px-2 py-0.5 text-[11px] font-bold text-sky-100 cursor-pointer"
          >
            <option value="6">6×6</option>
            <option value="8">8×8</option>
            <option value="10">10×10</option>
            <option value="12">12×12</option>
            <option value="15">15×15</option>
            <option value="custom">
              {maze ? `${maze.width}×${maze.height} (Perso)` : 'Perso...'}
            </option>
          </select>

          <button
            type="button"
            disabled={sim.isTraining || changingMap}
            onClick={() => void handleQuickMapChange()}
            className="btn-navy inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
            title="Changer de carte instantanément (nouvelle seed)"
          >
            <Shuffle className="h-3 w-3 text-amber-300" />
            {changingMap ? '...' : 'Changer Map'}
          </button>
        </div>

        <span className="h-4 w-px bg-sky-400/25" />

        <button
          type="button"
          onClick={() => setCameraView(cameraView === 'isometric' ? 'top' : 'isometric')}
          className="rounded-md p-1 text-sky-200 hover:bg-sky-500/20 hover:text-white cursor-pointer"
          title="Vue 3D / Vue de dessus"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            sim.resetTrajectory();
            setResetCameraSignal((n) => n + 1);
          }}
          className="rounded-md p-1 text-sky-200 hover:bg-sky-500/20 hover:text-white cursor-pointer"
          title="Réinitialiser trajet et caméra"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* TOP-RIGHT: Gold-Framed PAS & SCORE Plaque */}
      <div className="gold-panel absolute right-6 top-4 z-20 min-w-[200px] rounded-xl px-5 py-3">
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-amber-300" />

        <div className="flex items-center justify-between text-base font-extrabold tracking-wide">
          <span className="text-sky-100">PAS :</span>
          <span className="text-cyan-300 drop-shadow">{sim.steps}</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-base font-extrabold tracking-wide">
          <span className="text-sky-100">SCORE :</span>
          <span
            className={`drop-shadow ${
              sim.score >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {sim.score >= 0 ? `+${sim.score}` : sim.score}
          </span>
        </div>
      </div>

      {/* LEFT FLOATING GOLD CONTROL DOCK — exact 5 buttons from Image 1 */}
      <div className="gold-panel absolute left-6 top-1/2 z-20 mt-4 w-[205px] -translate-y-1/2 rounded-2xl p-3">
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-amber-300" />

        <div className="flex flex-col gap-2.5">
          {/* 1. Jouer / Pause + Stop */}
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handlePlayButton}
              className="btn-navy flex flex-1 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-bold cursor-pointer"
            >
              {!isRunning ? (
                <>
                  <Play className="h-4 w-4 fill-amber-300 text-amber-300" /> Jouer
                </>
              ) : sim.isPaused ? (
                <>
                  <Play className="h-4 w-4 fill-emerald-300 text-emerald-300" /> Reprendre
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4 text-amber-300" /> Pause
                </>
              )}
            </button>
            {isRunning && (
              <button
                type="button"
                onClick={() => void sim.stopAction()}
                className="rounded-xl border border-rose-400/70 bg-rose-700/90 px-2.5 text-white hover:bg-rose-600 cursor-pointer"
                title="Arrêter"
              >
                <Square className="h-3.5 w-3.5 fill-white" />
              </button>
            )}
          </div>

          {/* 2. Q-Learning */}
          <div className="relative">
            {algorithm === 'q_learning' && (
              <span className="absolute -left-4 top-1/2 -translate-y-1/2 text-amber-300 drop-shadow">
                ▶
              </span>
            )}
            <button
              type="button"
              disabled={sim.isTraining}
              onClick={() => {
                setAlgorithm('q_learning');
                if (mode === 'before') setMode('training');
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-bold cursor-pointer ${
                algorithm === 'q_learning' ? 'btn-gold' : 'btn-navy'
              }`}
            >
              <GitBranch className="h-4 w-4" /> Q-Learning
            </button>
          </div>

          {/* 3. SARSA */}
          <div className="relative">
            {algorithm === 'sarsa' && (
              <span className="absolute -left-4 top-1/2 -translate-y-1/2 text-amber-300 drop-shadow">
                ▶
              </span>
            )}
            <button
              type="button"
              disabled={sim.isTraining}
              onClick={() => {
                setAlgorithm('sarsa');
                if (mode === 'before') setMode('training');
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-bold cursor-pointer ${
                algorithm === 'sarsa' ? 'btn-gold' : 'btn-navy'
              }`}
            >
              <RefreshCw className="h-4 w-4" /> SARSA
            </button>
          </div>

          {/* 4. Nouveau labyrinthe */}
          <button
            type="button"
            onClick={() => setMazeDialogOpen(true)}
            className="btn-navy flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold cursor-pointer"
          >
            <Box className="h-4 w-4 shrink-0 text-sky-300" />
            <span>Nouveau labyrinthe</span>
          </button>

          {/* 5. Paramètres */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="btn-navy flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-bold cursor-pointer"
          >
            <Settings className="h-4 w-4 text-sky-300" /> Paramètres
          </button>
        </div>
      </div>

      {/* Error Toast */}
      {(initError || sim.errorMessage) && (
        <div className="absolute left-1/2 top-16 z-30 -translate-x-1/2 rounded-xl border border-rose-400/70 bg-rose-950/90 px-4 py-2 text-xs font-medium text-rose-100 shadow-lg">
          {initError || sim.errorMessage}
        </div>
      )}

      {/* BOTTOM FLOATING LEGEND + GOLD DÉTAILS BUTTON */}
      <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-4 rounded-full border border-sky-400/40 bg-[#081d3d]/90 py-1.5 pl-5 pr-2 shadow-2xl backdrop-blur-md">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-sky-100">
          <span className="h-3 w-3 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          Agent
        </span>
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-sky-100">
          <span className="h-3 w-3 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
          Piège
        </span>
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-sky-100">
          <span className="h-3 w-3 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          Sortie
        </span>

        <span className="h-5 w-px bg-sky-400/30" />

        <button
          type="button"
          onClick={() => {
            setDetailsTab('stats');
            setDetailsOpen(true);
          }}
          className="btn-gold inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-extrabold tracking-wider cursor-pointer"
        >
          <Info className="h-4 w-4" /> DÉTAILS
        </button>
      </div>

      {/* DÉTAILS DE LA SIMULATION Modal */}
      <DetailsModal
        open={detailsOpen}
        initialTab={detailsTab}
        onClose={() => setDetailsOpen(false)}
        algorithm={algorithm}
        episode={sim.episode}
        steps={sim.steps}
        score={sim.score}
        epsilon={sim.currentEpsilon}
        statusLabel={sim.statusLabel}
        convergence={sim.convergence}
        activeRunId={sim.activeRunId}
      />
    </div>
  );
};
