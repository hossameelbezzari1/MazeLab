import { useEffect, useRef } from 'react';
import type { SimulationEvent } from '@/Types/simulation';

function buildWsUrl(runId: string): string {
  const envWs = import.meta.env.VITE_WS_BASE_URL as string | undefined;
  if (envWs) {
    return `${envWs.replace(/\/$/, '')}/ws/runs/${encodeURIComponent(runId)}`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/runs/${encodeURIComponent(runId)}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapWsEvent(raw: any): SimulationEvent {
  switch (raw.type) {
    case 'started':
      return { type: 'started', runId: raw.run_id, config: raw.config ?? {} };
    case 'step':
      return {
        type: 'step',
        episode: raw.episode,
        position: raw.position,
        action: raw.action,
        reward: raw.reward,
        steps: raw.steps,
      };
    case 'episode_end':
      return {
        type: 'episode_end',
        metrics: {
          episode: raw.metrics.episode,
          steps: raw.metrics.steps,
          reward: raw.metrics.reward,
          success: Boolean(raw.metrics.success),
          terminated: Boolean(raw.metrics.terminated),
          truncated: Boolean(raw.metrics.truncated),
          hitTrap: Boolean(raw.metrics.hit_trap),
          epsilon: raw.metrics.epsilon,
        },
      };
    case 'progress':
      return {
        type: 'progress',
        runId: raw.run_id,
        episode: raw.episode,
        totalEpisodes: raw.total_episodes,
        epsilon: raw.epsilon,
        rollingSuccessRate: raw.rolling_success_rate,
        rollingReward: raw.rolling_reward,
      };
    case 'paused':
      return { type: 'paused', runId: raw.run_id };
    case 'resumed':
      return { type: 'resumed', runId: raw.run_id };
    case 'completed':
      return {
        type: 'completed',
        runId: raw.run_id,
        summary: raw.summary,
        evaluation: raw.evaluation,
      };
    case 'stopped':
      return { type: 'stopped', runId: raw.run_id, summary: raw.summary };
    default:
      return { type: 'error', runId: raw.run_id, message: raw.message ?? 'Unknown WS event' };
  }
}

export function useWebSocket(
  runId: string | null,
  onEvent: (event: SimulationEvent) => void
): void {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!runId) return;
    const ws = new WebSocket(buildWsUrl(runId));

    ws.onmessage = (msg) => {
      try {
        const parsed = JSON.parse(msg.data as string);
        onEventRef.current(mapWsEvent(parsed));
      } catch {
        // ignore malformed frame
      }
    };

    ws.onerror = () => {
      onEventRef.current({ type: 'error', runId, message: 'Connexion WebSocket interrompue.' });
    };

    return () => {
      ws.close();
    };
  }, [runId]);
}
