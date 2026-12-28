export type Algorithm = 'random' | 'q_learning' | 'sarsa';
export type TrainableAlgorithm = Exclude<Algorithm, 'random'>;
export type Action = 0 | 1 | 2 | 3;

export interface RewardsConfig {
  step: number;
  wall: number;
  trap: number;
  goal: number;
}

export interface TrainingConfig {
  mazeId: string;
  algorithm: TrainableAlgorithm;
  alpha: number;
  gamma: number;
  epsilon: number;
  episodes: number;
  maxSteps: number;
  seed: number;
  rewards: RewardsConfig;
  epsilonDecay: boolean;
  epsilonMin: number;
  streamSteps?: boolean;
  stepDelayMs?: number;
  warmStart?: boolean;
}

export interface EpisodeMetrics {
  episode: number;
  steps: number;
  reward: number;
  success: boolean;
  terminated: boolean;
  truncated: boolean;
  hitTrap?: boolean;
  epsilon?: number;
}

export interface TrajectoryStep {
  row: number;
  col: number;
  action: Action | null;
  reward: number;
  steps: number;
  event: string;
}

export interface EvaluationResult {
  mazeId: string;
  algorithm: Algorithm;
  trained?: boolean;
  episodes: number;
  successRate: number;
  trapRate: number;
  truncationRate: number;
  avgStepsSuccess: number | null;
  avgStepsAll: number;
  avgReward: number;
  bfsLength: number;
  optimalityGap: number | null;
  trajectory: TrajectoryStep[];
}

export interface RunSummary {
  episodesCompleted: number;
  durationSec: number;
  convergenceEpisode: number | null;
  finalRollingSuccessRate: number;
  finalRollingReward: number;
  evalSuccessRate: number;
  evalAvgStepsSuccess: number | null;
  evalAvgReward: number;
  bfsLength: number;
}

export interface RunSnapshot {
  runId: string;
  status: 'pending' | 'running' | 'paused' | 'completed' | 'stopped' | 'error';
  createdAt: string;
  durationSec: number;
  currentEpisode: number;
  totalEpisodes: number;
  currentEpsilon: number;
  config: Record<string, unknown>;
  summary: Partial<RunSummary>;
  evaluation: Partial<EvaluationResult>;
  episodes: EpisodeMetrics[];
  error: string | null;
}
