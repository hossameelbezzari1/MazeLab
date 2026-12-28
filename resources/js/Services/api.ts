import type { ComparisonResponse, StoredResultsResponse } from '@/Types/api';
import type {
  ExperimentReport,
  ExperimentRequestPayload,
  GeneralizationReport,
  GeneralizationRequestPayload,
  GeneralizationTestMetric,
} from '@/Types/experiments';
import type { MazeCreateParams, MazeData, MazeSummary } from '@/Types/maze';
import type {
  Algorithm,
  EpisodeMetrics,
  EvaluationResult,
  RewardsConfig,
  RunSnapshot,
  RunSummary,
  TrainableAlgorithm,
  TrainingConfig,
} from '@/Types/training';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const err = (await res.json()) as { detail?: string };
      if (err.detail) detail = err.detail;
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

// --- Explicit snake_case -> camelCase mappers ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapMaze(raw: any): MazeData {
  return {
    mazeId: raw.maze_id,
    height: raw.height,
    width: raw.width,
    seed: raw.seed,
    difficulty: raw.difficulty,
    start: raw.start,
    goal: raw.goal,
    walls: raw.walls,
    traps: raw.traps ?? [],
    bfsPath: raw.bfs_path ?? [],
    bfsLength: raw.bfs_length ?? 0,
    solvable: Boolean(raw.solvable),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapEvaluation(raw: any): EvaluationResult {
  return {
    mazeId: raw.maze_id ?? '',
    algorithm: raw.algorithm ?? 'random',
    trained: raw.trained !== undefined ? Boolean(raw.trained) : true,
    episodes: raw.episodes ?? 0,
    successRate: raw.success_rate ?? 0,
    trapRate: raw.trap_rate ?? 0,
    truncationRate: raw.truncation_rate ?? 0,
    avgStepsSuccess: raw.avg_steps_success ?? null,
    avgStepsAll: raw.avg_steps_all ?? 0,
    avgReward: raw.avg_reward ?? 0,
    bfsLength: raw.bfs_length ?? 0,
    optimalityGap: raw.optimality_gap ?? null,
    trajectory: raw.trajectory ?? [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRunSummary(raw: any): Partial<RunSummary> {
  if (!raw) return {};
  return {
    episodesCompleted: raw.episodes_completed,
    durationSec: raw.duration_sec,
    convergenceEpisode: raw.convergence_episode ?? null,
    finalRollingSuccessRate: raw.final_rolling_success_rate,
    finalRollingReward: raw.final_rolling_reward,
    evalSuccessRate: raw.eval_success_rate,
    evalAvgStepsSuccess: raw.eval_avg_steps_success ?? null,
    evalAvgReward: raw.eval_avg_reward,
    bfsLength: raw.bfs_length,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRunSnapshot(raw: any): RunSnapshot {
  return {
    runId: raw.run_id,
    status: raw.status,
    createdAt: raw.created_at ?? '',
    durationSec: raw.duration_sec ?? 0,
    currentEpisode: raw.current_episode ?? 0,
    totalEpisodes: raw.total_episodes ?? 0,
    currentEpsilon: raw.current_epsilon ?? 0,
    config: raw.config ?? {},
    summary: mapRunSummary(raw.summary),
    evaluation: raw.evaluation ? mapEvaluation(raw.evaluation) : {},
    episodes: (raw.episodes ?? []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (e: any): EpisodeMetrics => ({
        episode: e.episode,
        steps: e.steps,
        reward: e.reward,
        success: Boolean(e.success),
        terminated: Boolean(e.terminated),
        truncated: Boolean(e.truncated),
        hitTrap: Boolean(e.hit_trap),
        epsilon: e.epsilon,
      })
    ),
    error: raw.error ?? null,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapExperimentReport(raw: any): ExperimentReport {
  return {
    experimentId: raw.experiment_id,
    createdAt: raw.created_at ?? '',
    mazeId: raw.maze_id,
    bfsLength: raw.bfs_length ?? 0,
    parameter: raw.parameter,
    values: raw.values ?? [],
    algorithms: raw.algorithms ?? [],
    seeds: raw.seeds ?? [],
    episodes: raw.episodes ?? 0,
    maxSteps: raw.max_steps ?? 300,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    results: (raw.results ?? []).map((r: any) => ({
      parameter: r.parameter,
      value: r.value,
      algorithm: r.algorithm,
      successRateMean: r.success_rate_mean,
      successRateStd: r.success_rate_std,
      avgStepsSuccessMean: r.avg_steps_success_mean ?? null,
      avgRewardMean: r.avg_reward_mean,
      avgRewardStd: r.avg_reward_std,
      convergenceEpisodeMean: r.convergence_episode_mean ?? null,
      durationSecMean: r.duration_sec_mean,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      perSeed: (r.per_seed ?? []).map((s: any) => ({
        seed: s.seed,
        successRate: s.success_rate,
        avgStepsSuccess: s.avg_steps_success ?? null,
        avgReward: s.avg_reward,
        convergenceEpisode: s.convergence_episode ?? null,
        durationSec: s.duration_sec,
      })),
    })),
  };
}

export const api = {
  async health(): Promise<{ status: string; service: string; version: string }> {
    return request('/api/health');
  },

  async createMaze(params: MazeCreateParams): Promise<MazeData> {
    const raw = await request('/api/maze/new', {
      method: 'POST',
      body: JSON.stringify({
        difficulty: params.difficulty,
        height: params.height,
        width: params.width,
        num_traps: params.numTraps,
        seed: params.seed,
      }),
    });
    return mapMaze(raw);
  },

  async getMaze(mazeId: string): Promise<MazeData> {
    const raw = await request(`/api/maze/${encodeURIComponent(mazeId)}`);
    return mapMaze(raw);
  },

  async listMazes(): Promise<MazeSummary[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = await request<{ mazes: any[] }>('/api/mazes');
    return raw.mazes.map((m) => ({
      mazeId: m.maze_id,
      height: m.height,
      width: m.width,
      seed: m.seed,
      difficulty: m.difficulty,
      numTraps: m.num_traps,
      bfsLength: m.bfs_length,
    }));
  },

  async startTraining(config: TrainingConfig): Promise<{ runId: string; status: string; wsUrl: string }> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = await request<any>('/api/train', {
      method: 'POST',
      body: JSON.stringify({
        maze_id: config.mazeId,
        algorithm: config.algorithm,
        alpha: config.alpha,
        gamma: config.gamma,
        epsilon: config.epsilon,
        episodes: config.episodes,
        max_steps: config.maxSteps,
        seed: config.seed,
        rewards: config.rewards,
        epsilon_decay: config.epsilonDecay,
        epsilon_min: config.epsilonMin,
        stream_steps: config.streamSteps ?? false,
        step_delay_ms: config.stepDelayMs ?? 0,
        warm_start: config.warmStart ?? false,
      }),
    });
    return { runId: raw.run_id, status: raw.status, wsUrl: raw.ws_url };
  },

  async getRun(runId: string): Promise<RunSnapshot> {
    const raw = await request(`/api/runs/${encodeURIComponent(runId)}`);
    return mapRunSnapshot(raw);
  },

  async pauseRun(runId: string): Promise<RunSnapshot> {
    const raw = await request(`/api/runs/${encodeURIComponent(runId)}/pause`, { method: 'POST' });
    return mapRunSnapshot(raw);
  },

  async resumeRun(runId: string): Promise<RunSnapshot> {
    const raw = await request(`/api/runs/${encodeURIComponent(runId)}/resume`, { method: 'POST' });
    return mapRunSnapshot(raw);
  },

  async stopRun(runId: string): Promise<RunSnapshot> {
    const raw = await request(`/api/runs/${encodeURIComponent(runId)}/stop`, { method: 'POST' });
    return mapRunSnapshot(raw);
  },

  async evaluate(params: {
    mazeId: string;
    algorithm: Algorithm;
    episodes?: number;
    maxSteps?: number;
    seed?: number;
    rewards?: RewardsConfig;
  }): Promise<EvaluationResult> {
    const raw = await request('/api/evaluate', {
      method: 'POST',
      body: JSON.stringify({
        maze_id: params.mazeId,
        algorithm: params.algorithm,
        episodes: params.episodes ?? 30,
        max_steps: params.maxSteps ?? 300,
        seed: params.seed ?? 42,
        rewards: params.rewards ?? { step: -1, wall: -5, trap: -100, goal: 100 },
      }),
    });
    return mapEvaluation(raw);
  },

  async compare(mazeId: string, episodes = 30, maxSteps = 300, seed = 42): Promise<ComparisonResponse> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = await request<any>(
      `/api/compare/${encodeURIComponent(mazeId)}?episodes=${episodes}&max_steps=${maxSteps}&seed=${seed}`
    );
    return {
      mazeId: raw.maze_id,
      bfsLength: raw.bfs_length,
      bfsPath: raw.bfs_path ?? [],
      agents: {
        random: mapEvaluation(raw.agents.random),
        q_learning: mapEvaluation(raw.agents.q_learning),
        sarsa: mapEvaluation(raw.agents.sarsa),
      },
    };
  },

  async runExperiment(payload: ExperimentRequestPayload): Promise<ExperimentReport> {
    const raw = await request('/api/experiments', {
      method: 'POST',
      body: JSON.stringify({
        maze_id: payload.mazeId,
        parameter: payload.parameter,
        values: payload.values,
        algorithms: payload.algorithms,
        seeds: payload.seeds,
        episodes: payload.episodes,
        max_steps: payload.maxSteps,
        base_alpha: payload.baseAlpha,
        base_gamma: payload.baseGamma,
        base_epsilon: payload.baseEpsilon,
        rewards: payload.rewards,
      }),
    });
    return mapExperimentReport(raw);
  },

  async runGeneralization(payload: GeneralizationRequestPayload): Promise<GeneralizationReport> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = await request<any>('/api/generalization', {
      method: 'POST',
      body: JSON.stringify({
        maze_id: payload.mazeId,
        algorithm: payload.algorithm,
        new_maze_seed: payload.newMazeSeed,
        alpha: payload.alpha,
        gamma: payload.gamma,
        epsilon: payload.epsilon,
        episodes: payload.episodes,
        max_steps: payload.maxSteps,
        seed: payload.seed,
        rewards: payload.rewards,
      }),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mapGen = (t: any): GeneralizationTestMetric => ({
      ...mapEvaluation(t),
      convergenceEpisode: t.convergence_episode ?? null,
      durationSec: t.duration_sec,
    });
    return {
      algorithm: raw.algorithm,
      sourceMazeId: raw.source_maze_id,
      targetMazeId: raw.target_maze_id,
      targetMazeSeed: raw.target_maze_seed,
      tests: {
        A_in_domain: mapGen(raw.tests.A_in_domain),
        B_zero_shot: mapGen(raw.tests.B_zero_shot),
        C_from_scratch: mapGen(raw.tests.C_from_scratch),
        D_warm_start: mapGen(raw.tests.D_warm_start),
      },
    };
  },

  async listResults(): Promise<StoredResultsResponse> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = await request<any>('/api/results');
    return {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      runs: (raw.runs ?? []).map((r: any) => ({
        runId: r.run_id,
        status: r.status,
        createdAt: r.created_at ?? '',
        durationSec: r.duration_sec ?? 0,
        config: r.config ?? {},
        summary: r.summary ?? {},
      })),
      experiments: raw.experiments ?? [],
      mazes: raw.mazes ?? [],
    };
  },

  exportUrl(id: string, format: 'json' | 'csv'): string {
    return `${API_BASE}/api/results/${encodeURIComponent(id)}/export?format=${format}`;
  },

  async resetQTables(mazeId?: string, algorithm?: TrainableAlgorithm): Promise<{ deletedQTables: number }> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = await request<any>('/api/reset', {
      method: 'POST',
      body: JSON.stringify({ maze_id: mazeId ?? null, algorithm: algorithm ?? null }),
    });
    return { deletedQTables: raw.deleted_qtables ?? 0 };
  },
};
