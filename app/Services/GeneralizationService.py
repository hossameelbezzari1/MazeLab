from __future__ import annotations

from typing import Any, Dict, Optional

from algorithmes.environment import Maze
from algorithmes.experiments import run_generalization_tests
from app.Services.StorageService import StorageService
from config.settings import RewardConfig


class GeneralizationService:
    """Service wrapper persisting mazes and running `algorithmes.generalization`."""

    def __init__(self, storage: Optional[StorageService] = None) -> None:
        self.storage = storage or StorageService()

    def run_generalization_study(
        self,
        source_maze: Maze,
        algorithm: str = "q_learning",
        new_maze_seed: int = 999,
        alpha: float = 0.10,
        gamma: float = 0.90,
        epsilon: float = 0.15,
        episodes: int = 800,
        max_steps: int = 300,
        seed: int = 42,
        rewards: Optional[RewardConfig] = None,
    ) -> Dict[str, Any]:
        q_source, _ = self.storage.load_qtable(source_maze.maze_id, algorithm)
        target_maze, report = run_generalization_tests(
            source_maze=source_maze,
            algorithm=algorithm,
            source_q_table=q_source,
            new_maze_seed=new_maze_seed,
            alpha=alpha,
            gamma=gamma,
            epsilon=epsilon,
            episodes=episodes,
            max_steps=max_steps,
            seed=seed,
            rewards=rewards,
        )
        self.storage.save_maze(target_maze)
        return report
