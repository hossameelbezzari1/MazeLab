import React, { createContext, useCallback, useContext, useState } from 'react';
import type { MazeData } from '@/Types/maze';
import type { CameraView, PlaybackSpeed, SimulationMode } from '@/Types/simulation';
import type { Algorithm, RewardsConfig } from '@/Types/training';

export interface HyperparamsState {
  alpha: number;
  gamma: number;
  epsilon: number;
  episodes: number;
  maxSteps: number;
  seed: number;
  epsilonDecay: boolean;
  epsilonMin: number;
}

export interface SimulationStoreContextValue {
  maze: MazeData | null;
  setMaze: (maze: MazeData) => void;
  algorithm: Algorithm;
  setAlgorithm: (algo: Algorithm) => void;
  mode: SimulationMode;
  setMode: (mode: SimulationMode) => void;
  hyperparams: HyperparamsState;
  setHyperparams: React.Dispatch<React.SetStateAction<HyperparamsState>>;
  rewards: RewardsConfig;
  setRewards: React.Dispatch<React.SetStateAction<RewardsConfig>>;
  playbackSpeed: PlaybackSpeed;
  setPlaybackSpeed: (speed: PlaybackSpeed) => void;
  cameraView: CameraView;
  setCameraView: (view: CameraView) => void;
  showPathTrail: boolean;
  setShowPathTrail: (show: boolean) => void;
  showBfsPath: boolean;
  setShowBfsPath: (show: boolean) => void;
  audioEnabled: boolean;
  setAudioEnabled: (enabled: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  mazeDialogOpen: boolean;
  setMazeDialogOpen: (open: boolean) => void;
  resetDefaults: () => void;
}

const DEFAULT_HYPERPARAMS: HyperparamsState = {
  alpha: 0.1,
  gamma: 0.99,
  epsilon: 0.15,
  episodes: 1500,
  maxSteps: 300,
  seed: 42,
  epsilonDecay: false,
  epsilonMin: 0.05,
};

const DEFAULT_REWARDS: RewardsConfig = {
  step: -1,
  wall: -5,
  trap: -100,
  goal: 100,
};

const SimulationStoreContext = createContext<SimulationStoreContextValue | null>(null);

export const SimulationStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [maze, setMaze] = useState<MazeData | null>(null);
  const [algorithm, setAlgorithm] = useState<Algorithm>('q_learning');
  const [mode, setMode] = useState<SimulationMode>('before');
  const [hyperparams, setHyperparams] = useState<HyperparamsState>(DEFAULT_HYPERPARAMS);
  const [rewards, setRewards] = useState<RewardsConfig>(DEFAULT_REWARDS);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [cameraView, setCameraView] = useState<CameraView>('isometric');
  const [showPathTrail, setShowPathTrail] = useState(true);
  const [showBfsPath, setShowBfsPath] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mazeDialogOpen, setMazeDialogOpen] = useState(false);

  const resetDefaults = useCallback(() => {
    setHyperparams(DEFAULT_HYPERPARAMS);
    setRewards(DEFAULT_REWARDS);
  }, []);

  return React.createElement(
    SimulationStoreContext.Provider,
    {
      value: {
        maze,
        setMaze,
        algorithm,
        setAlgorithm,
        mode,
        setMode,
        hyperparams,
        setHyperparams,
        rewards,
        setRewards,
        playbackSpeed,
        setPlaybackSpeed,
        cameraView,
        setCameraView,
        showPathTrail,
        setShowPathTrail,
        showBfsPath,
        setShowBfsPath,
        audioEnabled,
        setAudioEnabled,
        settingsOpen,
        setSettingsOpen,
        mazeDialogOpen,
        setMazeDialogOpen,
        resetDefaults,
      },
    },
    children
  );
};

export function useSimulationStore(): SimulationStoreContextValue {
  const ctx = useContext(SimulationStoreContext);
  if (!ctx) {
    throw new Error('useSimulationStore must be used inside SimulationStoreProvider');
  }
  return ctx;
}
