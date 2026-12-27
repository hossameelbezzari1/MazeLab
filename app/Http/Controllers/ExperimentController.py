from __future__ import annotations

import json
from typing import Any, Dict

from fastapi import HTTPException
from fastapi.responses import PlainTextResponse, Response

from app.Http.Requests.ExperimentRequest import ExperimentRequest, GeneralizationRequest
from app.Services.ExperimentService import ExperimentService
from app.Services.GeneralizationService import GeneralizationService
from app.Services.MazeService import MazeService
from app.Services.StorageService import StorageService
from config.settings import RewardConfig


class ExperimentController:
    def __init__(
        self,
        maze_service: MazeService,
        experiment_service: ExperimentService,
        generalization_service: GeneralizationService,
        storage_service: StorageService,
    ) -> None:
        self.maze_service = maze_service
        self.experiment_service = experiment_service
        self.generalization_service = generalization_service
        self.storage_service = storage_service

    def run(self, payload: ExperimentRequest) -> Dict[str, Any]:
        maze = self.maze_service.get_maze(payload.maze_id)
        if maze is None:
            raise HTTPException(status_code=404, detail=f"Maze '{payload.maze_id}' not found.")

        return self.experiment_service.run_experiment(
            maze=maze,
            parameter=payload.parameter,
            values=payload.values,
            algorithms=payload.algorithms,
            seeds=payload.seeds,
            episodes=payload.episodes,
            max_steps=payload.max_steps,
            base_alpha=payload.base_alpha,
            base_gamma=payload.base_gamma,
            base_epsilon=payload.base_epsilon,
            base_rewards=RewardConfig.from_dict(payload.rewards.model_dump()),
        )

    def generalization(self, payload: GeneralizationRequest) -> Dict[str, Any]:
        maze = self.maze_service.get_maze(payload.maze_id)
        if maze is None:
            raise HTTPException(status_code=404, detail=f"Maze '{payload.maze_id}' not found.")

        return self.generalization_service.run_generalization_study(
            source_maze=maze,
            algorithm=payload.algorithm,
            new_maze_seed=payload.new_maze_seed,
            alpha=payload.alpha,
            gamma=payload.gamma,
            epsilon=payload.epsilon,
            episodes=payload.episodes,
            max_steps=payload.max_steps,
            seed=payload.seed,
            rewards=RewardConfig.from_dict(payload.rewards.model_dump()),
        )

    def list_results(self) -> Dict[str, Any]:
        return {
            "runs": self.storage_service.list_runs(),
            "experiments": self.storage_service.list_experiments(),
            "mazes": self.storage_service.list_mazes(),
        }

    def export_result(self, run_id: str, fmt: str = "json") -> Response:
        run_data = self.storage_service.load_run(run_id)
        if run_data is not None:
            if fmt == "csv":
                csv_text = self.storage_service.export_run_csv(run_data)
                return PlainTextResponse(
                    content=csv_text,
                    media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="{run_id}.csv"'},
                )
            return Response(
                content=json.dumps(run_data, indent=2),
                media_type="application/json",
                headers={"Content-Disposition": f'attachment; filename="{run_id}.json"'},
            )

        exp_data = self.storage_service.load_experiment(run_id)
        if exp_data is not None:
            if fmt == "csv":
                csv_text = self.storage_service.export_experiment_csv(exp_data)
                return PlainTextResponse(
                    content=csv_text,
                    media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="{run_id}.csv"'},
                )
            return Response(
                content=json.dumps(exp_data, indent=2),
                media_type="application/json",
                headers={"Content-Disposition": f'attachment; filename="{run_id}.json"'},
            )

        raise HTTPException(status_code=404, detail=f"Result '{run_id}' not found.")
