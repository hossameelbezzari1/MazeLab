from __future__ import annotations

from fastapi import APIRouter, Query

from app.Http.Controllers.EvaluationController import EvaluationController
from app.Http.Controllers.ExperimentController import ExperimentController
from app.Http.Controllers.MazeController import MazeController
from app.Http.Controllers.TrainingController import TrainingController
from app.Http.Requests.ExperimentRequest import ExperimentRequest, GeneralizationRequest
from app.Http.Requests.MazeRequest import MazeRequest
from app.Http.Requests.TrainRequest import EvaluateRequest, ResetRequest, TrainRequest
from app.Services.EvaluationService import EvaluationService
from app.Services.ExperimentService import ExperimentService
from app.Services.GeneralizationService import GeneralizationService
from app.Services.MazeService import MazeService
from app.Services.SimulationService import SimulationService
from app.Services.StorageService import StorageService

storage_service = StorageService()
maze_service = MazeService(storage_service)
evaluation_service = EvaluationService(storage_service)
simulation_service = SimulationService(storage_service, evaluation_service)
experiment_service = ExperimentService(storage_service)
generalization_service = GeneralizationService(storage_service)

maze_controller = MazeController(maze_service)
training_controller = TrainingController(maze_service, simulation_service, storage_service)
evaluation_controller = EvaluationController(maze_service, evaluation_service)
experiment_controller = ExperimentController(
    maze_service, experiment_service, generalization_service, storage_service
)

router = APIRouter(prefix="/api", tags=["MazeLab API"])


@router.get("/health")
def health():
    return {"status": "ok", "service": "mazelab-rl", "version": "3.0.0"}


@router.post("/maze/new")
def create_maze(payload: MazeRequest):
    return maze_controller.create(payload)


@router.get("/maze/{maze_id}")
def get_maze(maze_id: str):
    return maze_controller.show(maze_id)


@router.get("/mazes")
def list_mazes():
    return {"mazes": maze_controller.index()}


@router.post("/train")
def start_training(payload: TrainRequest):
    return training_controller.start(payload)


@router.get("/runs/{run_id}")
def get_run(run_id: str):
    return training_controller.show(run_id)


@router.post("/runs/{run_id}/pause")
def pause_run(run_id: str):
    return training_controller.pause(run_id)


@router.post("/runs/{run_id}/resume")
def resume_run(run_id: str):
    return training_controller.resume(run_id)


@router.post("/runs/{run_id}/stop")
def stop_run(run_id: str):
    return training_controller.stop(run_id)


@router.post("/evaluate")
def evaluate_policy(payload: EvaluateRequest):
    return evaluation_controller.evaluate(payload)


@router.get("/compare/{maze_id}")
def compare_agents(
    maze_id: str,
    episodes: int = Query(default=30, ge=1, le=500),
    max_steps: int = Query(default=300, ge=10, le=5000),
    seed: int = Query(default=42, ge=0),
):
    return evaluation_controller.compare(
        maze_id=maze_id, episodes=episodes, max_steps=max_steps, seed=seed
    )


@router.post("/experiments")
def run_experiments(payload: ExperimentRequest):
    return experiment_controller.run(payload)


@router.post("/generalization")
def run_generalization(payload: GeneralizationRequest):
    return experiment_controller.generalization(payload)


@router.get("/results")
def list_results():
    return experiment_controller.list_results()


@router.get("/results/{run_id}/export")
def export_result(run_id: str, format: str = Query(default="json", pattern="^(json|csv)$")):
    return experiment_controller.export_result(run_id=run_id, fmt=format)


@router.post("/reset")
def reset_qtables(payload: ResetRequest):
    return training_controller.reset(payload)
