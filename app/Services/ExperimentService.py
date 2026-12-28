from __future__ import annotations

from typing import Any, Dict, List, Optional

from algorithmes.environment import Maze
from algorithmes.experiments import run_hyperparameter_experiment
from app.Services.StorageService import StorageService
from config.settings import RewardConfig


class ExperimentService:
    """Service wrapper persisting results from `algorithmes.experiments`."""

    def __init__(self, storage: Optional[StorageService] = None) -> None:
        self.storage = storage or StorageService()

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
        payload = run_hyperparameter_experiment(
            maze=maze,
            parameter=parameter,
            values=values,
            algorithms=algorithms,
            seeds=seeds,
            episodes=episodes,
            max_steps=max_steps,
            base_alpha=base_alpha,
            base_gamma=base_gamma,
            base_epsilon=base_epsilon,
            base_rewards=base_rewards,
        )
        self.storage.save_experiment(payload["experiment_id"], payload)
        return payload
