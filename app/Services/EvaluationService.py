from __future__ import annotations

from typing import Any, Dict, List, Optional

import numpy as np

from app.Algorithms.EpsilonGreedy import select_greedy
from app.Algorithms.RandomAgent import RandomAgent
from app.Environments.MazeEnv import MazeEnv
from app.Models.Maze import Maze
from app.Services.StorageService import StorageService
from config.settings import RewardConfig


class EvaluationService:
    """
    Evaluate Random, Q-Learning, or SARSA policies without modifying the Q-table
    and with greedy action selection (epsilon = 0) for trained models.
    """

    def __init__(self, storage: Optional[StorageService] = None) -> None:
        self.storage = storage or StorageService()

    def evaluate_policy(
        self,
        maze: Maze,
        algorithm: str,
        q_table: Optional[np.ndarray] = None,
        episodes: int = 50,
        max_steps: int = 300,
        rewards: Optional[RewardConfig] = None,
        seed: int = 42,
        record_trajectory: bool = True,
    ) -> Dict[str, Any]:
        env = MazeEnv(maze=maze, rewards=rewards or RewardConfig(), max_steps=max_steps)
        rng = np.random.default_rng(seed)

        if algorithm == "random":
            random_agent = RandomAgent(num_actions=4, seed=seed)
            q_copy = None
        else:
            if q_table is None:
                loaded_q, _ = self.storage.load_qtable(maze.maze_id, algorithm)
                if loaded_q is None:
                    q_copy = np.zeros((maze.num_states, 4), dtype=np.float64)
                else:
                    q_copy = loaded_q.copy()
            else:
                if q_table.shape != (maze.num_states, 4):
                    raise ValueError(
                        f"Q-table shape {q_table.shape} does not match maze size "
                        f"({maze.num_states}, 4)."
                    )
                q_copy = q_table.copy()
            random_agent = None

        successes = 0
        traps = 0
        truncations = 0
        all_steps: List[int] = []
        success_steps: List[int] = []
        all_rewards: List[float] = []
        sample_trajectory: List[Dict[str, Any]] = []
        best_trajectory: Optional[List[Dict[str, Any]]] = None
        best_steps = max_steps + 1

        for ep in range(episodes):
            state, info = env.reset(seed=seed + ep)
            ep_reward = 0.0
            ep_steps = 0
            traj: List[Dict[str, Any]] = []
            if record_trajectory and (ep == 0 or best_trajectory is None):
                traj.append(
                    {
                        "row": info["row"],
                        "col": info["col"],
                        "action": None,
                        "reward": 0.0,
                        "steps": 0,
                        "event": "start",
                    }
                )

            done = False
            last_info = info
            while not done:
                if algorithm == "random":
                    assert random_agent is not None
                    action = random_agent.select_action(state, explore=True)
                else:
                    assert q_copy is not None
                    action = select_greedy(q_copy[state], rng)

                next_state, reward, terminated, truncated, step_info = env.step(action)
                ep_reward += reward
                ep_steps += 1
                state = next_state
                last_info = step_info
                done = terminated or truncated

                if record_trajectory and (ep == 0 or best_trajectory is None):
                    traj.append(
                        {
                            "row": step_info["row"],
                            "col": step_info["col"],
                            "action": int(action),
                            "reward": float(reward),
                            "steps": ep_steps,
                            "event": step_info["event"],
                        }
                    )

            all_steps.append(ep_steps)
            all_rewards.append(ep_reward)

            if last_info["success"]:
                successes += 1
                success_steps.append(ep_steps)
                if record_trajectory and ep_steps < best_steps:
                    best_steps = ep_steps
                    best_trajectory = traj
            elif last_info["hit_trap"]:
                traps += 1
            else:
                truncations += 1

            if ep == 0 and record_trajectory:
                sample_trajectory = traj

        env.close()

        success_rate = (successes / episodes) * 100.0 if episodes > 0 else 0.0
        trap_rate = (traps / episodes) * 100.0 if episodes > 0 else 0.0
        truncation_rate = (truncations / episodes) * 100.0 if episodes > 0 else 0.0

        avg_steps_success: Optional[float] = (
            float(np.mean(success_steps)) if success_steps else None
        )
        avg_steps_all = float(np.mean(all_steps)) if all_steps else 0.0
        avg_reward = float(np.mean(all_rewards)) if all_rewards else 0.0
        bfs_length = maze.bfs_length
        optimality_gap: Optional[float] = (
            round(avg_steps_success - bfs_length, 3)
            if avg_steps_success is not None
            else None
        )

        return {
            "maze_id": maze.maze_id,
            "algorithm": algorithm,
            "episodes": episodes,
            "success_rate": round(success_rate, 2),
            "trap_rate": round(trap_rate, 2),
            "truncation_rate": round(truncation_rate, 2),
            "avg_steps_success": (
                round(avg_steps_success, 2) if avg_steps_success is not None else None
            ),
            "avg_steps_all": round(avg_steps_all, 2),
            "avg_reward": round(avg_reward, 2),
            "bfs_length": bfs_length,
            "optimality_gap": optimality_gap,
            "trajectory": best_trajectory if best_trajectory is not None else sample_trajectory,
        }
