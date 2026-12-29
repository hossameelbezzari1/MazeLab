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
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { api } from '@/Services/api';
import { API_BASE_URL } from '@/Services/config';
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

const MODES: Array<{ value: SimulationMode; label: string; title: string }> = [
  { value: 'before', label: 'Avant', title: 'Avant apprentissage — agent aléatoire' },
  { value: 'training', label: 'Entraînement', title: 'Entraînement de l’agent' },
  { value: 'after', label: 'Après', title: 'Après apprentissage' },
];

const TOOLBAR_GROUP =
  'flex h-[38px] shrink-0 items-center gap-0.5 rounded-lg border border-sky-400/15 bg-[#06172f]/75 p-0.5';

const TOOLBAR_BUTTON =
  'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-semibold leading-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-40';

const TOOLBAR_SPEED =
  'inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-md px-2 text-xs font-semibold leading-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300';

const TOOLBAR_ICON =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sky-200 transition-colors hover:bg-sky-400/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer';

// Keep the original MazeLab game theme. Only constrain the geometry of
// its existing blue/gold buttons so the global styles cannot make them oversized.
const DOCK_BUTTON =
  'relative inline-flex h-10 min-w-0 w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-2.5 text-left text-[13px] font-bold leading-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-45';

const DOCK_BUTTON_STYLE: React.CSSProperties = {
  boxSizing: 'border-box',
  height: 40,
  minHeight: 40,
  maxHeight: 40,
  padding: '0 10px',
  fontSize: 13,
  lineHeight: 1,
  borderRadius: 10,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'flex-start',
  gap: 10,
};

const DOCK_IDLE = 'btn-navy';
const DOCK_ACTIVE = 'btn-gold';
const DOCK_PLAY = 'btn-navy';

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
              : `Impossible de contacter le backend FastAPI (${API_BASE_URL || window.location.origin}).`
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

      {/* RESPONSIVE TOP HUD: emblem, compact toolbar and score */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 sm:inset-x-4 lg:inset-x-6 xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:items-center xl:gap-x-4">
        {/* Emblem */}
        <div className="order-1 flex min-w-0 flex-col items-start justify-center self-center">
          <h1 className="mazelab-title whitespace-nowrap text-2xl font-black leading-none tracking-wider sm:text-3xl lg:text-4xl xl:text-[42px]">
            MAZELAB
          </h1>
          <div className="mt-1 flex items-center gap-1">
            <span className="h-0.5 w-4 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-amber-200 sm:w-6" />
            <span className="whitespace-nowrap rounded-md border border-amber-300/60 bg-gradient-to-b from-[#13386b] to-[#081d3d] px-2 py-0.5 text-[9px] font-extrabold leading-none tracking-[0.16em] text-amber-200 shadow-md sm:px-3 sm:text-[11px]">
              RL EDITION
            </span>
            <span className="h-0.5 w-4 rounded-full bg-gradient-to-l from-transparent via-amber-400 to-amber-200 sm:w-6" />
          </div>
        </div>

        {/* Toolbar: compact groups; never shrink individual labels or hide mobile controls */}
        <div className="pointer-events-auto order-3 col-span-2 flex min-w-0 justify-center xl:order-2 xl:col-span-1">
          <div
            role="toolbar"
            aria-label="Commandes de simulation"
            className="flex w-fit max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-sky-400/25 bg-[#081d3d]/90 p-1.5 shadow-[0_8px_25px_rgba(0,0,0,0.22)] backdrop-blur-md sm:gap-2"
          >
            {/* Simulation mode — short labels, equal height, active indicator */}
            <div role="group" aria-label="Mode de simulation" className={TOOLBAR_GROUP}>
              {MODES.map(({ value, label, title }) => (
                <button
                  key={value}
                  type="button"
                  disabled={sim.isTraining}
                  aria-label={title}
                  title={title}
                  aria-pressed={mode === value}
                  onClick={() => {
                    setMode(value);
                    if (value === 'before') setAlgorithm('random');
                    else if (algorithm === 'random') setAlgorithm('q_learning');
                  }}
                  className={`${TOOLBAR_BUTTON} ${
                    mode === value
                      ? 'bg-cyan-400/20 text-cyan-100 ring-1 ring-inset ring-cyan-400/50'
                      : 'text-sky-200/75 hover:bg-sky-400/10 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Playback speed */}
            <div role="group" aria-label="Vitesse de lecture" className={TOOLBAR_GROUP}>
              {SPEEDS.map((speed) => (
                <button
                  key={speed}
                  type="button"
                  aria-label={`Vitesse ×${speed}`}
                  aria-pressed={playbackSpeed === speed}
                  onClick={() => setPlaybackSpeed(speed)}
                  className={`${TOOLBAR_SPEED} tabular-nums ${
                    playbackSpeed === speed
                      ? 'bg-amber-400 text-slate-950 shadow-sm'
                      : 'text-sky-200/75 hover:bg-sky-400/10 hover:text-white'
                  }`}
                >
                  ×{speed}
                </button>
              ))}
            </div>

            {/* Map size + generate another map */}
            <div role="group" aria-label="Labyrinthe" className={TOOLBAR_GROUP}>
              <div className="relative flex h-8 shrink-0 items-center">
                <select
                  aria-label="Taille du labyrinthe"
                  title={maze ? `${maze.width} × ${maze.height}` : 'Taille du labyrinthe'}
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
                  className="h-8 w-[88px] min-w-0 appearance-none rounded-md border border-sky-400/20 bg-[#0b2446] pl-2.5 pr-6 text-xs font-semibold leading-none text-sky-100 outline-none transition-colors hover:border-sky-400/50 focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <option value="6">6×6</option>
                  <option value="8">8×8</option>
                  <option value="10">10×10</option>
                  <option value="12">12×12</option>
                  <option value="15">15×15</option>
                  <option value="custom">{maze ? `${maze.width}×${maze.height}` : 'Perso...'}</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
              </div>
              <button
                type="button"
                disabled={sim.isTraining || changingMap}
                onClick={() => void handleQuickMapChange()}
                aria-label="Changer de carte — nouvelle seed"
                title="Générer une nouvelle carte de même taille"
                className={`${TOOLBAR_BUTTON} border border-sky-400/20 bg-sky-500/10 text-sky-100 hover:border-sky-400/50 hover:bg-sky-400/20`}
              >
                <Shuffle
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 shrink-0 text-amber-300 ${changingMap ? 'animate-pulse' : ''}`}
                />
                <span>{changingMap ? 'Génération…' : 'Changer'}</span>
              </button>
            </div>

            {/* Camera and trajectory controls */}
            <div role="group" aria-label="Caméra et trajet" className={TOOLBAR_GROUP}>
              <button
                type="button"
                onClick={() => setCameraView(cameraView === 'isometric' ? 'top' : 'isometric')}
                aria-label={cameraView === 'isometric' ? 'Vue de dessus' : 'Vue isométrique'}
                aria-pressed={cameraView === 'top'}
                title={cameraView === 'isometric' ? 'Vue de dessus' : 'Vue isométrique'}
                className={`${TOOLBAR_ICON} ${cameraView === 'top' ? 'bg-cyan-400/20 text-cyan-100' : ''}`}
              >
                <Eye className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  sim.resetTrajectory();
                  setResetCameraSignal((n) => n + 1);
                }}
                aria-label="Réinitialiser le trajet et la caméra"
                title="Réinitialiser trajet et caméra"
                className={TOOLBAR_ICON}
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* Score plaque — compact and aligned with the emblem */}
        <div className="gold-panel pointer-events-auto relative order-2 min-w-[116px] self-start rounded-xl px-3 py-2 sm:min-w-[158px] sm:px-4 sm:py-2.5 xl:order-3">
          <span className="pointer-events-none absolute left-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-300" />
          <span className="pointer-events-none absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-300" />
          <span className="pointer-events-none absolute bottom-1 left-1 h-1.5 w-1.5 rounded-full bg-amber-300" />
          <span className="pointer-events-none absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-300" />

          <div className="flex items-center justify-between gap-3 whitespace-nowrap text-xs font-extrabold tracking-wide sm:text-sm">
            <span className="text-sky-100">PAS :</span>
            <span className="tabular-nums text-cyan-300 drop-shadow">{sim.steps}</span>
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-3 whitespace-nowrap text-xs font-extrabold tracking-wide sm:text-sm">
            <span className="text-sky-100">SCORE :</span>
            <span
              className={`tabular-nums drop-shadow ${
                sim.score >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {sim.score >= 0 ? `+${sim.score}` : sim.score}
            </span>
          </div>
        </div>
      </div>

      {/* GAME DOCK: original navy/gold game theme with compact dimensions */}
      <div
        role="group"
        aria-label="Commandes de jeu"
        className="gold-panel absolute inset-x-3 bottom-[5.75rem] z-20 rounded-xl p-2.5 md:inset-x-auto md:bottom-auto md:left-4 md:top-1/2 md:w-[205px] md:-translate-y-1/2 md:rounded-2xl lg:left-6"
        style={{ padding: 10 }}
      >
        <span aria-hidden="true" className="pointer-events-none absolute left-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span aria-hidden="true" className="pointer-events-none absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1 h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-300" />

        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-1 md:gap-2">
          {/* Play / pause / resume. Stop stays aligned next to the main action. */}
          <div className="col-span-2 flex min-w-0 items-center gap-1 sm:col-span-1">
            <button
              type="button"
              onClick={handlePlayButton}
              className={`${DOCK_BUTTON} ${DOCK_PLAY} flex-1`}
              style={DOCK_BUTTON_STYLE}
              title={!isRunning ? 'Jouer' : sim.isPaused ? 'Reprendre' : 'Pause'}
            >
              {!isRunning ? (
                <>
                  <Play className="h-4 w-4 shrink-0 fill-amber-300 text-amber-300" />
                  <span className="truncate">Jouer</span>
                </>
              ) : sim.isPaused ? (
                <>
                  <Play className="h-4 w-4 shrink-0 fill-emerald-300 text-emerald-300" />
                  <span className="truncate">Reprendre</span>
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4 shrink-0 text-amber-300" />
                  <span className="truncate">Pause</span>
                </>
              )}
            </button>
            {isRunning && (
              <button
                type="button"
                onClick={() => void sim.stopAction()}
                aria-label="Arrêter la simulation"
                title="Arrêter la simulation"
                className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-400/30 bg-rose-500/15 text-rose-200 transition-colors hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            )}
          </div>

          {/* Q-Learning */}
          <button
            type="button"
            disabled={sim.isTraining}
            aria-pressed={algorithm === 'q_learning'}
            onClick={() => {
              setAlgorithm('q_learning');
              if (mode === 'before') setMode('training');
            }}
            className={`${DOCK_BUTTON} ${algorithm === 'q_learning' ? DOCK_ACTIVE : DOCK_IDLE}`}
            style={DOCK_BUTTON_STYLE}
          >
            <GitBranch
              className={`h-4 w-4 shrink-0 ${algorithm === 'q_learning' ? 'text-amber-50' : 'text-sky-300'}`}
            />
            <span className="min-w-0 flex-1 truncate">Q-Learning</span>
            {algorithm === 'q_learning' && (
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-amber-50" />
            )}
          </button>

          {/* SARSA */}
          <button
            type="button"
            disabled={sim.isTraining}
            aria-pressed={algorithm === 'sarsa'}
            onClick={() => {
              setAlgorithm('sarsa');
              if (mode === 'before') setMode('training');
            }}
            className={`${DOCK_BUTTON} ${algorithm === 'sarsa' ? DOCK_ACTIVE : DOCK_IDLE}`}
            style={DOCK_BUTTON_STYLE}
          >
            <RefreshCw
              className={`h-4 w-4 shrink-0 ${algorithm === 'sarsa' ? 'text-amber-50' : 'text-sky-300'}`}
            />
            <span className="min-w-0 flex-1 truncate">SARSA</span>
            {algorithm === 'sarsa' && (
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-amber-50" />
            )}
          </button>

          {/* Generate another maze */}
          <button
            type="button"
            onClick={() => setMazeDialogOpen(true)}
            aria-label="Nouveau labyrinthe"
            title="Nouveau labyrinthe"
            className={`${DOCK_BUTTON} ${DOCK_IDLE}`}
            style={DOCK_BUTTON_STYLE}
          >
            <Box className="h-4 w-4 shrink-0 text-sky-300" />
            <span className="hidden min-w-0 truncate md:inline">Nouveau labyrinthe</span>
            <span className="min-w-0 truncate md:hidden">Nouveau</span>
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Paramètres"
            className={`${DOCK_BUTTON} ${DOCK_IDLE}`}
            style={DOCK_BUTTON_STYLE}
          >
            <Settings className="h-4 w-4 shrink-0 text-sky-300" />
            <span className="min-w-0 truncate">Paramètres</span>
          </button>
        </div>
      </div>

      {/* Error Toast */}
      {(initError || sim.errorMessage) && (
        <div role="alert" className="absolute left-1/2 top-[11rem] z-30 w-max max-w-[calc(100%_-_1.5rem)] -translate-x-1/2 rounded-xl border border-rose-400/70 bg-rose-950/90 px-4 py-2 text-center text-xs font-medium text-rose-100 shadow-lg md:top-32 xl:top-24">
          {initError || sim.errorMessage}
        </div>
      )}

      {/* BOTTOM FLOATING LEGEND + GOLD DÉTAILS BUTTON */}
      <div className="absolute bottom-3 left-1/2 z-20 flex w-max max-w-[calc(100%_-_1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 rounded-2xl border border-sky-400/40 bg-[#081d3d]/90 px-2.5 py-1.5 shadow-2xl backdrop-blur-md sm:bottom-5 sm:gap-x-4 sm:rounded-full sm:pl-5 sm:pr-2">
        <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-sky-100 sm:gap-2 sm:text-xs">
          <span className="h-3 w-3 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          Agent
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-sky-100 sm:gap-2 sm:text-xs">
          <span className="h-3 w-3 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
          Piège
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-sky-100 sm:gap-2 sm:text-xs">
          <span className="h-3 w-3 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          Sortie
        </span>

        <span className="hidden h-5 w-px shrink-0 bg-sky-400/30 sm:block" />

        <button
          type="button"
          onClick={() => {
            setDetailsTab('stats');
            setDetailsOpen(true);
          }}
          className="btn-gold inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-extrabold tracking-wider cursor-pointer sm:gap-2 sm:px-5 sm:text-sm"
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
