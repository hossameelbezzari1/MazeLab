from __future__ import annotations

from typing import Any, Dict

from fastapi import HTTPException

from app.Http.Requests.TrainRequest import ResetRequest, TrainRequest
from app.Services.MazeService import MazeService
from app.Services.SimulationService import SimulationService
from app.Services.StorageService import StorageService
from config.settings import RewardConfig


class TrainingController:
    def __init__(
        self,
        maze_service: MazeService,
        simulation_service: SimulationService,
        storage_service: StorageService,
    ) -> None:
        self.maze_service = maze_service
        self.simulation_service = simulation_service
        self.storage_service = storage_service

    def start(self, payload: TrainRequest) -> Dict[str, Any]:
        maze = self.maze_service.get_maze(payload.maze_id)
        if maze is None:
            raise HTTPException(status_code=404, detail=f"Maze '{payload.maze_id}' not found.")

        run_id = self.simulation_service.start_training(
            maze=maze,
            algorithm=payload.algorithm,
            alpha=payload.alpha,
            gamma=payload.gamma,
            epsilon=payload.epsilon,
            episodes=payload.episodes,
            max_steps=payload.max_steps,
            seed=payload.seed,
            rewards=RewardConfig.from_dict(payload.rewards.model_dump()),
            epsilon_decay=payload.epsilon_decay,
            epsilon_min=payload.epsilon_min,
            stream_steps=payload.stream_steps,
            step_delay_ms=payload.step_delay_ms,
            warm_start=payload.warm_start,
        )
        return {"run_id": run_id, "status": "running", "ws_url": f"/ws/runs/{run_id}"}

    def show(self, run_id: str) -> Dict[str, Any]:
        snapshot = self.simulation_service.get_run_snapshot(run_id)
        if snapshot is None:
            raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found.")
        return snapshot

    def pause(self, run_id: str) -> Dict[str, Any]:
        snapshot = self.simulation_service.pause_run(run_id)
        if snapshot is None:
            raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found.")
        return snapshot

    def resume(self, run_id: str) -> Dict[str, Any]:
        snapshot = self.simulation_service.resume_run(run_id)
        if snapshot is None:
            raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found.")
        return snapshot

    def stop(self, run_id: str) -> Dict[str, Any]:
        snapshot = self.simulation_service.stop_run(run_id)
        if snapshot is None:
            raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found.")
        return snapshot

    def reset(self, payload: ResetRequest) -> Dict[str, Any]:
        deleted = self.storage_service.reset_qtables(
            maze_id=payload.maze_id,
            algorithm=payload.algorithm,
        )
        return {"deleted_qtables": deleted}
