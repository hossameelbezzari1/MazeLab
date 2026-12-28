"""
Sous-package `algorithmes.environment` :
Regroupe la structure logique du labyrinthe (`Maze`), le générateur procédural
(`generate_maze`), le solveur BFS (`find_safe_path_bfs`), la fonction de récompense
(`RewardConfig`, `compute_step_reward`) et l'environnement Gymnasium (`MazeEnv`).
"""

from algorithmes.environment.bfs import find_safe_path_bfs
from algorithmes.environment.generator import generate_maze
from algorithmes.environment.maze import ACTION_DELTAS, OPPOSITE_ACTION, Maze
from algorithmes.environment.maze_env import MazeEnv
from algorithmes.environment.rewards import RewardConfig, compute_step_reward

__all__ = [
    "ACTION_DELTAS",
    "OPPOSITE_ACTION",
    "Maze",
    "generate_maze",
    "MazeEnv",
    "RewardConfig",
    "compute_step_reward",
    "find_safe_path_bfs",
]
