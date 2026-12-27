import type { Algorithm, EvaluationResult, RewardsConfig, TrainableAlgorithm } from './training';

export type ExperimentParameter =
  | 'alpha'
  | 'gamma'
  | 'epsilon'
  | 'trap_penalty'
  | 'step_reward';

export interface ExperimentRequestPayload {
  mazeId: string;
  parameter: ExperimentParameter;
  values: number[];
  algorithms: Algorithm[];
  seeds: number[];
  episodes: number;
  maxSteps: number;
  baseAlpha: number;
  baseGamma: number;
  baseEpsilon: number;
  rewards: RewardsConfig;
}

export interface ExperimentSeedRow {
  seed: number;
  successRate: number;
  avgStepsSuccess: number | null;
  avgReward: number;
  convergenceEpisode: number | null;
  durationSec: number;
}

export interface ExperimentResultRow {
  parameter: ExperimentParameter;
  value: number;
  algorithm: Algorithm;
  successRateMean: number;
  successRateStd: number;
  avgStepsSuccessMean: number | null;
  avgRewardMean: number;
  avgRewardStd: number;
  convergenceEpisodeMean: number | null;
  durationSecMean: number;
  perSeed: ExperimentSeedRow[];
}

export interface ExperimentReport {
  experimentId: string;
  createdAt: string;
  mazeId: string;
  bfsLength: number;
  parameter: ExperimentParameter;
  values: number[];
  algorithms: Algorithm[];
  seeds: number[];
  episodes: number;
  maxSteps: number;
  results: ExperimentResultRow[];
}

export interface GeneralizationRequestPayload {
  mazeId: string;
  algorithm: TrainableAlgorithm;
  newMazeSeed: number;
  alpha: number;
  gamma: number;
  epsilon: number;
  episodes: number;
  maxSteps: number;
  seed: number;
  rewards: RewardsConfig;
}

export interface GeneralizationTestMetric extends EvaluationResult {
  convergenceEpisode?: number | null;
  durationSec?: number;
}

export interface GeneralizationReport {
  algorithm: TrainableAlgorithm;
  sourceMazeId: string;
  targetMazeId: string;
  targetMazeSeed: number;
  tests: {
    A_in_domain: GeneralizationTestMetric;
    B_zero_shot: GeneralizationTestMetric;
    C_from_scratch: GeneralizationTestMetric;
    D_warm_start: GeneralizationTestMetric;
  };
}
