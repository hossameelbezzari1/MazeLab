from __future__ import annotations

from typing import Any, Dict

from fastapi import HTTPException

from app.Http.Requests.TrainRequest import EvaluateRequest
from app.Services.EvaluationService import EvaluationService
from app.Services.MazeService import MazeService
from config.settings import RewardConfig


class EvaluationController:
    def __init__(
        self,
        maze_service: MazeService,
        evaluation_service: EvaluationService,
    ) -> None:
        self.maze_service = maze_service
        self.evaluation_service = evaluation_service

    def evaluate(self, payload: EvaluateRequest) -> Dict[str, Any]:
        maze = self.maze_service.get_maze(payload.maze_id)
        if maze is None:
            raise HTTPException(status_code=404, detail=f"Maze '{payload.maze_id}' not found.")

        return self.evaluation_service.evaluate_policy(
            maze=maze,
            algorithm=payload.algorithm,
            episodes=payload.episodes,
            max_steps=payload.max_steps,
            rewards=RewardConfig.from_dict(payload.rewards.model_dump()),
            seed=payload.seed,
            record_trajectory=True,
        )

    def compare(self, maze_id: str, episodes: int = 30, max_steps: int = 300, seed: int = 42) -> Dict[str, Any]:
        maze = self.maze_service.get_maze(maze_id)
        if maze is None:
            raise HTTPException(status_code=404, detail=f"Maze '{maze_id}' not found.")

        results: Dict[str, Any] = {}
        for algo in ("random", "q_learning", "sarsa"):
            results[algo] = self.evaluation_service.evaluate_policy(
                maze=maze,
                algorithm=algo,
                episodes=episodes,
                max_steps=max_steps,
                seed=seed,
                record_trajectory=True,
            )
        return {
            "maze_id": maze.maze_id,
            "bfs_length": maze.bfs_length,
            "bfs_path": [{"row": r, "col": c} for r, c in maze.bfs_path],
            "agents": results,
        }
