from __future__ import annotations

from typing import Any, Dict, List

from fastapi import HTTPException

from app.Http.Requests.MazeRequest import MazeRequest
from app.Services.MazeService import MazeService


class MazeController:
    def __init__(self, maze_service: MazeService) -> None:
        self.maze_service = maze_service

    def create(self, payload: MazeRequest) -> Dict[str, Any]:
        try:
            maze = self.maze_service.create_maze(
                difficulty=payload.difficulty,
                height=payload.height,
                width=payload.width,
                num_traps=payload.num_traps,
                seed=payload.seed,
            )
            return maze.to_dict()
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    def show(self, maze_id: str) -> Dict[str, Any]:
        maze = self.maze_service.get_maze(maze_id)
        if maze is None:
            raise HTTPException(status_code=404, detail=f"Maze '{maze_id}' not found.")
        return maze.to_dict()

    def index(self) -> List[Dict[str, Any]]:
        return self.maze_service.list_mazes()
