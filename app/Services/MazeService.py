from __future__ import annotations

from typing import Any, Dict, List, Optional

from algorithmes.environment import Maze, generate_maze
from app.Services.StorageService import StorageService


class MazeService:
    """Create, validate, and retrieve mazes."""

    def __init__(self, storage: Optional[StorageService] = None) -> None:
        self.storage = storage or StorageService()

    def create_maze(
        self,
        difficulty: str = "medium",
        height: Optional[int] = None,
        width: Optional[int] = None,
        num_traps: Optional[int] = None,
        seed: int = 42,
    ) -> Maze:
        maze = generate_maze(
            height=height,
            width=width,
            num_traps=num_traps,
            difficulty=difficulty,
            seed=seed,
        )
        self.storage.save_maze(maze)
        return maze

    def get_maze(self, maze_id: str) -> Optional[Maze]:
        return self.storage.load_maze(maze_id)

    def list_mazes(self) -> List[Dict[str, Any]]:
        return self.storage.list_mazes()
