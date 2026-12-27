from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import numpy as np

from app.Models.Maze import Maze
from app.Services.EvaluationService import EvaluationService
from app.Services.SimulationService import train_agent_sync
from app.Services.StorageService import StorageService
from config.settings import RewardConfig


class ExperimentService:
    """
    Runs reproducible single-parameter hyperparameter & reward experiments
    across multiple seeds for Q-Learning and SARSA, plus Random baseline.
    """

    def __init__(self, storage: Optional[StorageService] = None) -> None:
        self.storage = storage or StorageService()
        self.evaluation_service = EvaluationService(self.storage)

    def run_experiment(
        self,
        maze: Maze,
        parameter: str,
        values: List[float],
        algorithms: Optional[List[str]] = None,
        seeds: Optional[List[int]] = None,
        episodes: int = 800,
        max_steps: int = 300,
        base_alpha: float = 0.10,
        base_gamma: float = 0.90,
        base_epsilon: float = 0.15,
        base_rewards: Optional[RewardConfig] = None,
    ) -> Dict[str, Any]:
        experiment_id = f"exp-{parameter}-{uuid.uuid4().hex[:8]}"
        algos = algorithms or ["q_learning", "sarsa"]
        seed_list = seeds or [42, 43, 44]
        base_rew = base_rewards or RewardConfig()

        rows: List[Dict[str, Any]] = []

        for val in values:
            for algo in algos:
                alpha = base_alpha
                gamma = base_gamma
                epsilon = base_epsilon
                rew_dict = base_rew.to_dict()

                if parameter == "alpha":
                    alpha = float(val)
                elif parameter == "gamma":
                    gamma = float(val)
                elif parameter == "epsilon":
                    epsilon = float(val)
                elif parameter == "trap_penalty":
                    rew_dict["trap"] = float(val)
                elif parameter == "step_reward":
                    rew_dict["step"] = float(val)
                else:
                    raise ValueError(
                        f"Unsupported experiment parameter: {parameter}. "
                        "Expected alpha, gamma, epsilon, trap_penalty, or step_reward."
                    )

                rew_cfg = RewardConfig.from_dict(rew_dict)
                seed_success_rates: List[float] = []
                seed_steps_success: List[float] = []
                seed_rewards: List[float] = []
                seed_conv: List[int] = []
                seed_durations: List[float] = []
                per_seed: List[Dict[str, Any]] = []

                for s in seed_list:
                    if algo == "random":
                        eval_res = self.evaluation_service.evaluate_policy(
                            maze=maze,
                            algorithm="random",
                            episodes=30,
                            max_steps=max_steps,
                            rewards=rew_cfg,
                            seed=s,
                            record_trajectory=False,
                        )
                        seed_success_rates.append(eval_res["success_rate"])
                        if eval_res["avg_steps_success"] is not None:
                            seed_steps_success.append(eval_res["avg_steps_success"])
                        seed_rewards.append(eval_res["avg_reward"])
                        seed_durations.append(0.0)
                        per_seed.append(
                            {
                                "seed": s,
                                "success_rate": eval_res["success_rate"],
                                "avg_steps_success": eval_res["avg_steps_success"],
                                "avg_reward": eval_res["avg_reward"],
                                "convergence_episode": None,
                                "duration_sec": 0.0,
                            }
                        )
                    else:
                        _, train_res = train_agent_sync(
                            maze=maze,
                            algorithm=algo,
                            alpha=alpha,
                            gamma=gamma,
                            epsilon=epsilon,
                            episodes=episodes,
                            max_steps=max_steps,
                            seed=s,
                            rewards=rew_cfg,
                        )
                        ev = train_res["evaluation"]
                        seed_success_rates.append(ev["success_rate"])
                        if ev["avg_steps_success"] is not None:
                            seed_steps_success.append(ev["avg_steps_success"])
                        seed_rewards.append(ev["avg_reward"])
                        if train_res["convergence_episode"] is not None:
                            seed_conv.append(int(train_res["convergence_episode"]))
                        seed_durations.append(float(train_res["duration_sec"]))
                        per_seed.append(
                            {
                                "seed": s,
                                "success_rate": ev["success_rate"],
                                "avg_steps_success": ev["avg_steps_success"],
                                "avg_reward": ev["avg_reward"],
                                "convergence_episode": train_res["convergence_episode"],
                                "duration_sec": train_res["duration_sec"],
                            }
                        )

                rows.append(
                    {
                        "parameter": parameter,
                        "value": val,
                        "algorithm": algo,
                        "success_rate_mean": round(float(np.mean(seed_success_rates)), 2),
                        "success_rate_std": round(float(np.std(seed_success_rates)), 2),
                        "avg_steps_success_mean": (
                            round(float(np.mean(seed_steps_success)), 2)
                            if seed_steps_success
                            else None
                        ),
                        "avg_reward_mean": round(float(np.mean(seed_rewards)), 2),
                        "avg_reward_std": round(float(np.std(seed_rewards)), 2),
                        "convergence_episode_mean": (
                            round(float(np.mean(seed_conv)), 1) if seed_conv else None
                        ),
                        "duration_sec_mean": round(float(np.mean(seed_durations)), 4),
                        "per_seed": per_seed,
                    }
                )

        payload = {
            "experiment_id": experiment_id,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "maze_id": maze.maze_id,
            "bfs_length": maze.bfs_length,
            "parameter": parameter,
            "values": values,
            "algorithms": algos,
            "seeds": seed_list,
            "episodes": episodes,
            "max_steps": max_steps,
            "base_config": {
                "alpha": base_alpha,
                "gamma": base_gamma,
                "epsilon": base_epsilon,
                "rewards": base_rew.to_dict(),
            },
            "results": rows,
        }
        self.storage.save_experiment(experiment_id, payload)
        return payload
