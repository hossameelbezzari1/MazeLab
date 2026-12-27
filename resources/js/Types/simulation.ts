import type { Position } from './maze';
import type { Action, EpisodeMetrics, EvaluationResult, RunSummary } from './training';

export type SimulationMode = 'before' | 'training' | 'after';
export type CameraView = 'isometric' | 'top';
export type PlaybackSpeed = 0.5 | 1 | 2 | 4;

export type SimulationEvent =
  | { type: 'started'; runId: string; config: Record<string, unknown> }
  | { type: 'step'; episode?: number; position: Position; action: Action; reward: number; steps: number }
  | { type: 'episode_end'; metrics: EpisodeMetrics }
  | {
      type: 'progress';
      runId: string;
      episode: number;
      totalEpisodes: number;
      epsilon: number;
      rollingSuccessRate: number;
      rollingReward: number;
    }
  | { type: 'paused'; runId: string }
  | { type: 'resumed'; runId: string }
  | { type: 'completed'; runId: string; summary?: Partial<RunSummary>; evaluation?: Partial<EvaluationResult> }
  | { type: 'stopped'; runId: string; summary?: Partial<RunSummary> }
  | { type: 'error'; runId?: string; message: string };
