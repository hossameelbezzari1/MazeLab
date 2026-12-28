"""
===============================================================================
Modèle logique du labyrinthe — `algorithmes/environment/maze.py`
===============================================================================
Définit la structure de données `Maze` représentant une grille 2D de taille H × W :
- Chaque cellule (row, col) possède 4 murs booléens : [Haut, Droite, Bas, Gauche].
- Encodage des états discrets : `state = row * width + col` (entier de 0 à H*W - 1).
- Encodage des 4 actions      : 0 = Haut, 1 = Droite, 2 = Bas, 3 = Gauche.
- Sérialisation JSON (`to_dict` / `from_dict`) pour la sauvegarde et l'API FastAPI.
===============================================================================
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set, Tuple

from algorithmes.environment.bfs import find_safe_path_bfs

# Correspondance entre l'indice d'action et le déplacement (delta_row, delta_col)
# 0 = Haut (-1, 0), 1 = Droite (0, +1), 2 = Bas (+1, 0), 3 = Gauche (0, -1)
ACTION_DELTAS: Dict[int, Tuple[int, int]] = {
    0: (-1, 0),
    1: (0, 1),
    2: (1, 0),
    3: (0, -1),
}

# Direction opposée utilisée lors de l'ouverture d'un mur entre deux cellules voisines
OPPOSITE_ACTION: Dict[int, int] = {
    0: 2,
    1: 3,
    2: 0,
    3: 1,
}


@dataclass
class Maze:
    """Représentation logique d'un labyrinthe H × W avec murs, pièges et chemin BFS."""

    maze_id: str
    height: int
    width: int
    seed: int
    difficulty: str
    start: Tuple[int, int]
    goal: Tuple[int, int]
    walls: List[List[List[bool]]]  # walls[r][c] = [top, right, bottom, left]
    traps: List[Tuple[int, int]] = field(default_factory=list)
    bfs_path: List[Tuple[int, int]] = field(default_factory=list)
    solvable: bool = True

    @property
    def num_states(self) -> int:
        """Nombre total d'états discrets |S| = H × W."""
        return self.height * self.width

    @property
    def bfs_length(self) -> int:
        """Nombre minimal de pas entre le départ et la sortie (référence optimale)."""
        return max(0, len(self.bfs_path) - 1) if self.bfs_path else 0

    @property
    def trap_set(self) -> Set[Tuple[int, int]]:
        """Ensemble des coordonnées des pièges pour une recherche en O(1)."""
        return set(self.traps)

    def state_to_pos(self, state: int) -> Tuple[int, int]:
        """Convertit un identifiant d'état entier en coordonnées (row, col)."""
        return divmod(state, self.width)

    def pos_to_state(self, row: int, col: int) -> int:
        """Convertit des coordonnées (row, col) en identifiant d'état entier."""
        return row * self.width + col

    def in_bounds(self, row: int, col: int) -> bool:
        """Vérifie si la cellule (row, col) se trouve bien à l'intérieur de la grille."""
        return 0 <= row < self.height and 0 <= col < self.width

    def can_move(self, row: int, col: int, action: int) -> bool:
        """Vérifie si l'agent peut effectuer `action` depuis (row, col) sans mur ni sortie de grille."""
        if action not in ACTION_DELTAS:
            return False
        if self.walls[row][col][action]:
            return False
        dr, dc = ACTION_DELTAS[action]
        nr, nc = row + dr, col + dc
        return self.in_bounds(nr, nc)

    def find_safe_path_bfs(
        self, avoid_traps: bool = True
    ) -> Optional[List[Tuple[int, int]]]:
        """Calcule le plus court chemin entre start et goal via BFS."""
        return find_safe_path_bfs(self, avoid_traps=avoid_traps)

    def to_dict(self) -> Dict[str, Any]:
        """Sérialise le labyrinthe en dictionnaire JSON compatible avec l'API et le stockage."""
        return {
            "maze_id": self.maze_id,
            "height": self.height,
            "width": self.width,
            "seed": self.seed,
            "difficulty": self.difficulty,
            "start": {"row": self.start[0], "col": self.start[1]},
            "goal": {"row": self.goal[0], "col": self.goal[1]},
            "walls": self.walls,
            "traps": [{"row": r, "col": c} for r, c in self.traps],
            "bfs_path": [{"row": r, "col": c} for r, c in self.bfs_path],
            "bfs_length": self.bfs_length,
            "solvable": self.solvable,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Maze":
        """Reconstruit une instance `Maze` à partir d'un dictionnaire JSON sauvegardé."""
        start_d = data["start"]
        goal_d = data["goal"]
        start = (
            (int(start_d["row"]), int(start_d["col"]))
            if isinstance(start_d, dict)
            else (int(start_d[0]), int(start_d[1]))
        )
        goal = (
            (int(goal_d["row"]), int(goal_d["col"]))
            if isinstance(goal_d, dict)
            else (int(goal_d[0]), int(goal_d[1]))
        )
        traps = [
            (int(t["row"]), int(t["col"])) if isinstance(t, dict) else (int(t[0]), int(t[1]))
            for t in data.get("traps", [])
        ]
        bfs_path = [
            (int(p["row"]), int(p["col"])) if isinstance(p, dict) else (int(p[0]), int(p[1]))
            for p in data.get("bfs_path", [])
        ]
        return cls(
            maze_id=str(data["maze_id"]),
            height=int(data["height"]),
            width=int(data["width"]),
            seed=int(data["seed"]),
            difficulty=str(data.get("difficulty", "custom")),
            start=start,
            goal=goal,
            walls=data["walls"],
            traps=traps,
            bfs_path=bfs_path,
            solvable=bool(data.get("solvable", True)),
        )
