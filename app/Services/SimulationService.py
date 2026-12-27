from __future__ import annotations

import asyncio
import threading
import time
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

from app.Algorithms.QLearning import QLearningAgent
from app.Algorithms.SARSA import SARSAAgent
from app.Environments.MazeEnv import MazeEnv
from app.Models.Maze import Maze
from app.Services.EvaluationService import EvaluationService
from app.Services.StorageService import StorageService
from config.settings import RewardConfig


def compute_convergence_episode(
    successes: List[bool], window: int = 100, threshold: float = 0.90
) -> Optional[int]:
    """Return 1-indexed episode where rolling success rate over `window` first reaches `threshold`."""
    if len(successes) < window:
        return None
    running_sum = sum(1 for s in successes[:window] if s)
    if running_sum / window >= threshold:
        return window
    for idx in range(window, len(successes)):
        running_sum += int(successes[idx]) - int(successes[idx - window])
        if running_sum / window >= threshold:
            return idx + 1
    return None


def train_agent_sync(
    maze: Maze,
    algorithm: str,
    alpha: float = 0.10,
    gamma: float = 0.90,
    epsilon: float = 0.15,
    episodes: int = 2000,
    max_steps: int = 300,
    seed: int = 42,
    rewards: Optional[RewardConfig] = None,
    epsilon_decay: bool = False,
    epsilon_min: float = 0.05,
    initial_q_table: Optional[np.ndarray] = None,
) -> Tuple[np.ndarray, Dict[str, Any]]:
    """
    Synchronous training helper shared by ExperimentService, GeneralizationService,
    and Jupyter notebooks.
    """
    t0 = time.perf_counter()
    reward_cfg = rewards or RewardConfig()
    env = MazeEnv(maze=maze, rewards=reward_cfg, max_steps=max_steps)

    if algorithm == "q_learning":
        agent: QLearningAgent | SARSAAgent = QLearningAgent(
            num_states=maze.num_states,
            num_actions=4,
            alpha=alpha,
            gamma=gamma,
            epsilon=epsilon,
            seed=seed,
            initial_q_table=initial_q_table,
        )
    elif algorithm == "sarsa":
        agent = SARSAAgent(
            num_states=maze.num_states,
            num_actions=4,
            alpha=alpha,
            gamma=gamma,
            epsilon=epsilon,
            seed=seed,
            initial_q_table=initial_q_table,
        )
    else:
        raise ValueError(f"Unsupported training algorithm: {algorithm}")

    episode_metrics: List[Dict[str, Any]] = []
    success_flags: List[bool] = []

    for ep in range(1, episodes + 1):
        if epsilon_decay:
            frac = (ep - 1) / max(1, episodes - 1)
            cur_eps = max(epsilon_min, 1.0 - frac * (1.0 - epsilon_min))
        else:
            cur_eps = epsilon

        state, _ = env.reset(seed=seed + ep)
        ep_reward = 0.0
        ep_steps = 0
        terminated = False
        truncated = False
        last_info: Dict[str, Any] = {"success": False, "hit_trap": False}

        if isinstance(agent, SARSAAgent):
            action = agent.select_action(state, explore=True, epsilon_override=cur_eps)
            while not (terminated or truncated):
                next_state, reward, terminated, truncated, info = env.step(action)
                next_action = agent.select_action(
                    next_state, explore=True, epsilon_override=cur_eps
                )
                agent.update(state, action, reward, next_state, next_action, terminated)
                state = next_state
                action = next_action
                ep_reward += reward
                ep_steps += 1
                last_info = info
        else:
            while not (terminated or truncated):
                action = agent.select_action(state, explore=True, epsilon_override=cur_eps)
                next_state, reward, terminated, truncated, info = env.step(action)
                agent.update(state, action, reward, next_state, terminated)
                state = next_state
                ep_reward += reward
                ep_steps += 1
                last_info = info

        success = bool(last_info["success"])
        success_flags.append(success)
        episode_metrics.append(
            {
                "episode": ep,
                "steps": ep_steps,
                "reward": round(ep_reward, 2),
                "success": success,
                "terminated": terminated,
                "truncated": truncated,
                "hit_trap": bool(last_info["hit_trap"]),
                "epsilon": round(cur_eps, 4),
            }
        )

    env.close()
    duration_sec = round(time.perf_counter() - t0, 4)
    convergence_ep = compute_convergence_episode(success_flags, window=100, threshold=0.90)

    eval_service = EvaluationService()
    eval_summary = eval_service.evaluate_policy(
        maze=maze,
        algorithm=algorithm,
        q_table=agent.q_table,
        episodes=30,
        max_steps=max_steps,
        rewards=reward_cfg,
        seed=seed + 10_000,
        record_trajectory=True,
    )

    result = {
        "duration_sec": duration_sec,
        "convergence_episode": convergence_ep,
        "episodes": episode_metrics,
        "evaluation": eval_summary,
    }
    return agent.q_table.copy(), result


@dataclass
class RunState:
    run_id: str
    config: Dict[str, Any]
    status: str = "pending"
    created_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    duration_sec: float = 0.0
    current_episode: int = 0
    total_episodes: int = 0
    current_epsilon: float = 0.15
    episodes: List[Dict[str, Any]] = field(default_factory=list)
    summary: Dict[str, Any] = field(default_factory=dict)
    evaluation: Dict[str, Any] = field(default_factory=dict)
    error: Optional[str] = None
    pause_event: threading.Event = field(default_factory=threading.Event)
    stop_event: threading.Event = field(default_factory=threading.Event)
    subscribers: List[Tuple[asyncio.AbstractEventLoop, asyncio.Queue[Dict[str, Any]]]] = field(
        default_factory=list
    )
    lock: threading.Lock = field(default_factory=threading.Lock)

    def __post_init__(self) -> None:
        # pause_event is SET when running, CLEARED when paused
        self.pause_event.set()


class SimulationService:
    """
    Manages asynchronous RL training runs with real-time WebSocket event streaming,
    pause/resume/stop control, and local persistence.
    """

    def __init__(
        self,
        storage: Optional[StorageService] = None,
        evaluation_service: Optional[EvaluationService] = None,
    ) -> None:
        self.storage = storage or StorageService()
        self.evaluation_service = evaluation_service or EvaluationService(self.storage)
        self._runs: Dict[str, RunState] = {}
        self._lock = threading.Lock()

    def start_training(
        self,
        maze: Maze,
        algorithm: str,
        alpha: float = 0.10,
        gamma: float = 0.90,
        epsilon: float = 0.15,
        episodes: int = 2000,
        max_steps: int = 300,
        seed: int = 42,
        rewards: Optional[RewardConfig] = None,
        epsilon_decay: bool = False,
        epsilon_min: float = 0.05,
        stream_steps: bool = False,
        step_delay_ms: int = 0,
        warm_start: bool = False,
    ) -> str:
        run_id = f"run-{algorithm}-{uuid.uuid4().hex[:8]}"
        reward_cfg = rewards or RewardConfig()
        config = {
            "maze_id": maze.maze_id,
            "algorithm": algorithm,
            "alpha": alpha,
            "gamma": gamma,
            "epsilon": epsilon,
            "episodes": episodes,
            "max_steps": max_steps,
            "seed": seed,
            "rewards": reward_cfg.to_dict(),
            "epsilon_decay": epsilon_decay,
            "epsilon_min": epsilon_min,
            "stream_steps": stream_steps,
            "step_delay_ms": step_delay_ms,
            "warm_start": warm_start,
        }

        state = RunState(
            run_id=run_id,
            config=config,
            status="running",
            total_episodes=episodes,
            current_epsilon=epsilon,
        )
        with self._lock:
            self._runs[run_id] = state

        thread = threading.Thread(
            target=self._run_worker,
            args=(state, maze, reward_cfg),
            daemon=True,
            name=f"train-{run_id}",
        )
        thread.start()
        return run_id

    def _emit(self, state: RunState, event: Dict[str, Any]) -> None:
        with state.lock:
            subs = list(state.subscribers)
        for loop, queue in subs:
            try:
                loop.call_soon_threadsafe(queue.put_nowait, event)
            except Exception:
                continue

    def subscribe(
        self, run_id: str, loop: asyncio.AbstractEventLoop
    ) -> Optional[asyncio.Queue[Dict[str, Any]]]:
        with self._lock:
            state = self._runs.get(run_id)
        if state is None:
            return None
        queue: asyncio.Queue[Dict[str, Any]] = asyncio.Queue(maxsize=500)
        with state.lock:
            state.subscribers.append((loop, queue))
        return queue

    def unsubscribe(
        self, run_id: str, queue: asyncio.Queue[Dict[str, Any]]
    ) -> None:
        with self._lock:
            state = self._runs.get(run_id)
        if state is None:
            return
        with state.lock:
            state.subscribers = [
                (lp, q) for (lp, q) in state.subscribers if q is not queue
            ]

    def pause_run(self, run_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            state = self._runs.get(run_id)
        if state is None:
            return None
        if state.status == "running":
            state.pause_event.clear()
            state.status = "paused"
            self._emit(state, {"type": "paused", "run_id": run_id})
        return self.get_run_snapshot(run_id)

    def resume_run(self, run_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            state = self._runs.get(run_id)
        if state is None:
            return None
        if state.status == "paused":
            state.status = "running"
            state.pause_event.set()
            self._emit(state, {"type": "resumed", "run_id": run_id})
        return self.get_run_snapshot(run_id)

    def stop_run(self, run_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            state = self._runs.get(run_id)
        if state is None:
            return None
        state.stop_event.set()
        state.pause_event.set()
        if state.status in ("running", "paused", "pending"):
            state.status = "stopped"
        return self.get_run_snapshot(run_id)

    def get_run_snapshot(self, run_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            state = self._runs.get(run_id)
        if state is not None:
            return {
                "run_id": state.run_id,
                "status": state.status,
                "created_at": state.created_at,
                "duration_sec": state.duration_sec,
                "current_episode": state.current_episode,
                "total_episodes": state.total_episodes,
                "current_epsilon": state.current_epsilon,
                "config": state.config,
                "summary": state.summary,
                "evaluation": state.evaluation,
                "episodes": state.episodes,
                "error": state.error,
            }
        return self.storage.load_run(run_id)

    def _run_worker(
        self, state: RunState, maze: Maze, reward_cfg: RewardConfig
    ) -> None:
        cfg = state.config
        algorithm = cfg["algorithm"]
        episodes = int(cfg["episodes"])
        max_steps = int(cfg["max_steps"])
        seed = int(cfg["seed"])
        alpha = float(cfg["alpha"])
        gamma = float(cfg["gamma"])
        epsilon = float(cfg["epsilon"])
        epsilon_decay = bool(cfg.get("epsilon_decay", False))
        epsilon_min = float(cfg.get("epsilon_min", 0.05))
        stream_steps = bool(cfg.get("stream_steps", False))
        step_delay_ms = int(cfg.get("step_delay_ms", 0))
        warm_start = bool(cfg.get("warm_start", False))

        t0 = time.perf_counter()
        self._emit(
            state,
            {
                "type": "started",
                "run_id": state.run_id,
                "config": cfg,
            },
        )

        try:
            initial_q = None
            if warm_start:
                loaded_q, _ = self.storage.load_qtable(maze.maze_id, algorithm)
                if loaded_q is not None and loaded_q.shape == (maze.num_states, 4):
                    initial_q = loaded_q

            if algorithm == "q_learning":
                agent: QLearningAgent | SARSAAgent = QLearningAgent(
                    num_states=maze.num_states,
                    num_actions=4,
                    alpha=alpha,
                    gamma=gamma,
                    epsilon=epsilon,
                    seed=seed,
                    initial_q_table=initial_q,
                )
            elif algorithm == "sarsa":
                agent = SARSAAgent(
                    num_states=maze.num_states,
                    num_actions=4,
                    alpha=alpha,
                    gamma=gamma,
                    epsilon=epsilon,
                    seed=seed,
                    initial_q_table=initial_q,
                )
            else:
                raise ValueError(f"Unsupported algorithm: {algorithm}")

            env = MazeEnv(maze=maze, rewards=reward_cfg, max_steps=max_steps)
            success_flags: List[bool] = []
            progress_interval = max(1, episodes // 50)
            step_stream_interval = max(1, episodes // 15)

            for ep in range(1, episodes + 1):
                if state.stop_event.is_set():
                    break
                while not state.pause_event.is_set():
                    if state.stop_event.is_set():
                        break
                    time.sleep(0.05)
                if state.stop_event.is_set():
                    break

                if epsilon_decay:
                    frac = (ep - 1) / max(1, episodes - 1)
                    cur_eps = max(epsilon_min, 1.0 - frac * (1.0 - epsilon_min))
                else:
                    cur_eps = epsilon
                state.current_epsilon = round(cur_eps, 4)

                obs, _ = env.reset(seed=seed + ep)
                ep_reward = 0.0
                ep_steps = 0
                terminated = False
                truncated = False
                last_info: Dict[str, Any] = {"success": False, "hit_trap": False}
                emit_steps_this_ep = stream_steps and (
                    ep == 1 or ep == episodes or ep % step_stream_interval == 0
                )

                if isinstance(agent, SARSAAgent):
                    action = agent.select_action(obs, explore=True, epsilon_override=cur_eps)
                    while not (terminated or truncated):
                        if state.stop_event.is_set():
                            break
                        next_obs, reward, terminated, truncated, info = env.step(action)
                        next_action = agent.select_action(
                            next_obs, explore=True, epsilon_override=cur_eps
                        )
                        agent.update(obs, action, reward, next_obs, next_action, terminated)
                        ep_reward += reward
                        ep_steps += 1
                        if emit_steps_this_ep:
                            self._emit(
                                state,
                                {
                                    "type": "step",
                                    "episode": ep,
                                    "position": {"row": info["row"], "col": info["col"]},
                                    "action": int(action),
                                    "reward": float(reward),
                                    "steps": ep_steps,
                                },
                            )
                            if step_delay_ms > 0:
                                time.sleep(step_delay_ms / 1000.0)
                        obs = next_obs
                        action = next_action
                        last_info = info
                else:
                    while not (terminated or truncated):
                        if state.stop_event.is_set():
                            break
                        action = agent.select_action(obs, explore=True, epsilon_override=cur_eps)
                        next_obs, reward, terminated, truncated, info = env.step(action)
                        agent.update(obs, action, reward, next_obs, terminated)
                        ep_reward += reward
                        ep_steps += 1
                        if emit_steps_this_ep:
                            self._emit(
                                state,
                                {
                                    "type": "step",
                                    "episode": ep,
                                    "position": {"row": info["row"], "col": info["col"]},
                                    "action": int(action),
                                    "reward": float(reward),
                                    "steps": ep_steps,
                                },
                            )
                            if step_delay_ms > 0:
                                time.sleep(step_delay_ms / 1000.0)
                        obs = next_obs
                        last_info = info

                if state.stop_event.is_set():
                    break

                success = bool(last_info["success"])
                success_flags.append(success)
                ep_metric = {
                    "episode": ep,
                    "steps": ep_steps,
                    "reward": round(ep_reward, 2),
                    "success": success,
                    "terminated": terminated,
                    "truncated": truncated,
                    "hit_trap": bool(last_info["hit_trap"]),
                    "epsilon": round(cur_eps, 4),
                }
                state.episodes.append(ep_metric)
                state.current_episode = ep

                if ep % progress_interval == 0 or ep == episodes or emit_steps_this_ep:
                    window = state.episodes[-100:]
                    recent_success = (
                        sum(1 for e in window if e["success"]) / len(window) * 100.0
                    )
                    recent_reward = sum(e["reward"] for e in window) / len(window)
                    self._emit(
                        state,
                        {
                            "type": "episode_end",
                            "metrics": ep_metric,
                        },
                    )
                    self._emit(
                        state,
                        {
                            "type": "progress",
                            "run_id": state.run_id,
                            "episode": ep,
                            "total_episodes": episodes,
                            "epsilon": round(cur_eps, 4),
                            "rolling_success_rate": round(recent_success, 2),
                            "rolling_reward": round(recent_reward, 2),
                        },
                    )

            env.close()
            state.duration_sec = round(time.perf_counter() - t0, 4)

            # Save Q-table even if stopped early so user can inspect progress
            self.storage.save_qtable(
                maze_id=maze.maze_id,
                algorithm=algorithm,
                q_table=agent.q_table,
                metadata={
                    "run_id": state.run_id,
                    "episodes_completed": state.current_episode,
                    "alpha": alpha,
                    "gamma": gamma,
                    "epsilon": epsilon,
                    "seed": seed,
                },
            )

            eval_summary = self.evaluation_service.evaluate_policy(
                maze=maze,
                algorithm=algorithm,
                q_table=agent.q_table,
                episodes=30,
                max_steps=max_steps,
                rewards=reward_cfg,
                seed=seed + 10_000,
                record_trajectory=True,
            )
            state.evaluation = eval_summary

            conv_ep = compute_convergence_episode(success_flags, window=100, threshold=0.90)
            last_100 = state.episodes[-100:] if state.episodes else []
            state.summary = {
                "episodes_completed": state.current_episode,
                "duration_sec": state.duration_sec,
                "convergence_episode": conv_ep,
                "final_rolling_success_rate": (
                    round(sum(1 for e in last_100 if e["success"]) / len(last_100) * 100.0, 2)
                    if last_100
                    else 0.0
                ),
                "final_rolling_reward": (
                    round(sum(e["reward"] for e in last_100) / len(last_100), 2)
                    if last_100
                    else 0.0
                ),
                "eval_success_rate": eval_summary["success_rate"],
                "eval_avg_steps_success": eval_summary["avg_steps_success"],
                "eval_avg_reward": eval_summary["avg_reward"],
                "bfs_length": maze.bfs_length,
            }

            if state.stop_event.is_set():
                state.status = "stopped"
                self.storage.save_run(state.run_id, self.get_run_snapshot(state.run_id) or {})
                self._emit(
                    state,
                    {
                        "type": "stopped",
                        "run_id": state.run_id,
                        "summary": state.summary,
                    },
                )
            else:
                state.status = "completed"
                self.storage.save_run(state.run_id, self.get_run_snapshot(state.run_id) or {})
                self._emit(
                    state,
                    {
                        "type": "completed",
                        "run_id": state.run_id,
                        "summary": state.summary,
                        "evaluation": state.evaluation,
                    },
                )
        except Exception as exc:
            state.status = "error"
            state.error = str(exc)
            state.duration_sec = round(time.perf_counter() - t0, 4)
            self._emit(
                state,
                {
                    "type": "error",
                    "run_id": state.run_id,
                    "message": str(exc),
                },
            )
