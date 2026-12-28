from __future__ import annotations

from typing import Any, Dict, Optional

import numpy as np

from algorithmes.environment import Maze
from algorithmes.evaluation import evaluate_policy as run_policy_evaluation
from app.Services.StorageService import StorageService
from config.settings import RewardConfig


class EvaluationService:
    """Service wrapper connecting StorageService to `algorithmes.evaluator`."""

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
        resolved_q = q_table
        if algorithm != "random" and resolved_q is None:
            resolved_q, _ = self.storage.load_qtable(maze.maze_id, algorithm)

        return run_policy_evaluation(
            maze=maze,
            algorithm=algorithm,
            q_table=resolved_q,
            episodes=episodes,
            max_steps=max_steps,
            rewards=rewards,
            seed=seed,
            record_trajectory=record_trajectory,
        )
