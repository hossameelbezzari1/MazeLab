from __future__ import annotations

from typing import Any, Dict, Optional

from app.Models.Maze import Maze, generate_maze
from app.Services.EvaluationService import EvaluationService
from app.Services.SimulationService import train_agent_sync
from app.Services.StorageService import StorageService
from config.settings import RewardConfig


class GeneralizationService:
    """
    Bonus challenge (Section 7): compare A (In-domain), B (Zero-shot on a new maze),
    C (From scratch on the new maze), and D (Warm start on the new maze).
    """

    def __init__(self, storage: Optional[StorageService] = None) -> None:
        self.storage = storage or StorageService()
        self.evaluation_service = EvaluationService(self.storage)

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
        reward_cfg = rewards or RewardConfig()

        # Train or load Q-table on source maze
        q_source, _ = self.storage.load_qtable(source_maze.maze_id, algorithm)
        if q_source is None or q_source.shape != (source_maze.num_states, 4):
            q_source, _ = train_agent_sync(
                maze=source_maze,
                algorithm=algorithm,
                alpha=alpha,
                gamma=gamma,
                epsilon=epsilon,
                episodes=episodes,
                max_steps=max_steps,
                seed=seed,
                rewards=reward_cfg,
            )

        # Generate a new solvable maze of the same dimensions
        target_maze = generate_maze(
            height=source_maze.height,
            width=source_maze.width,
            num_traps=len(source_maze.traps),
            difficulty=source_maze.difficulty,
            seed=new_maze_seed,
        )
        self.storage.save_maze(target_maze)

        # A — In-domain
        test_a = self.evaluation_service.evaluate_policy(
            maze=source_maze,
            algorithm=algorithm,
            q_table=q_source,
            episodes=30,
            max_steps=max_steps,
            rewards=reward_cfg,
            seed=seed + 100,
            record_trajectory=False,
        )

        # B — Zero-shot (no Q-table update on new maze)
        test_b = self.evaluation_service.evaluate_policy(
            maze=target_maze,
            algorithm=algorithm,
            q_table=q_source,
            episodes=30,
            max_steps=max_steps,
            rewards=reward_cfg,
            seed=seed + 200,
            record_trajectory=False,
        )

        # C — From scratch on target maze
        _, train_c = train_agent_sync(
            maze=target_maze,
            algorithm=algorithm,
            alpha=alpha,
            gamma=gamma,
            epsilon=epsilon,
            episodes=episodes,
            max_steps=max_steps,
            seed=seed + 300,
            rewards=reward_cfg,
            initial_q_table=None,
        )

        # D — Warm start (initialize with source Q-table on target maze)
        _, train_d = train_agent_sync(
            maze=target_maze,
            algorithm=algorithm,
            alpha=alpha,
            gamma=gamma,
            epsilon=epsilon,
            episodes=episodes,
            max_steps=max_steps,
            seed=seed + 300,
            rewards=reward_cfg,
            initial_q_table=q_source,
        )

        return {
            "algorithm": algorithm,
            "source_maze_id": source_maze.maze_id,
            "target_maze_id": target_maze.maze_id,
            "target_maze_seed": new_maze_seed,
            "tests": {
                "A_in_domain": test_a,
                "B_zero_shot": test_b,
                "C_from_scratch": {
                    **train_c["evaluation"],
                    "convergence_episode": train_c["convergence_episode"],
                    "duration_sec": train_c["duration_sec"],
                },
                "D_warm_start": {
                    **train_d["evaluation"],
                    "convergence_episode": train_d["convergence_episode"],
                    "duration_sec": train_d["duration_sec"],
                },
            },
        }
