import type { Position } from './maze';
import type { EvaluationResult } from './training';

export interface ComparisonResponse {
  mazeId: string;
  bfsLength: number;
  bfsPath: Position[];
  agents: {
    random: EvaluationResult;
    q_learning: EvaluationResult;
    sarsa: EvaluationResult;
  };
}

export interface StoredResultsResponse {
  runs: Array<{
    runId: string;
    status: string;
    createdAt: string;
    durationSec: number;
    config: Record<string, unknown>;
    summary: Record<string, unknown>;
  }>;
  experiments: Array<Record<string, unknown>>;
  mazes: Array<Record<string, unknown>>;
}
