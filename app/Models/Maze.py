from __future__ import annotations

import hashlib
import random
from collections import deque
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set, Tuple

from config.settings import DIFFICULTY_PRESETS

# Action indices: 0 = Up, 1 = Right, 2 = Down, 3 = Left
ACTION_DELTAS: Dict[int, Tuple[int, int]] = {
    0: (-1, 0),
    1: (0, 1),
    2: (1, 0),
    3: (0, -1),
}

OPPOSITE_ACTION: Dict[int, int] = {
    0: 2,
    1: 3,
    2: 0,
    3: 1,
}


@dataclass
class Maze:
    """Logical H x W maze with per-cell walls [top, right, bottom, left] and traps."""

    maze_id: str
    height: int
    width: int
    seed: int
    difficulty: str
    start: Tuple[int, int]
    goal: Tuple[int, int]
    # walls[r][c] = [top, right, bottom, left] where True means wall blocks movement
    walls: List[List[List[bool]]]
    traps: List[Tuple[int, int]] = field(default_factory=list)
    bfs_path: List[Tuple[int, int]] = field(default_factory=list)
    solvable: bool = True

    @property
    def num_states(self) -> int:
        return self.height * self.width

    @property
    def bfs_length(self) -> int:
        return max(0, len(self.bfs_path) - 1) if self.bfs_path else 0

    @property
    def trap_set(self) -> Set[Tuple[int, int]]:
        return set(self.traps)

    def state_to_pos(self, state: int) -> Tuple[int, int]:
        return divmod(state, self.width)

    def pos_to_state(self, row: int, col: int) -> int:
        return row * self.width + col

    def in_bounds(self, row: int, col: int) -> bool:
        return 0 <= row < self.height and 0 <= col < self.width

    def can_move(self, row: int, col: int, action: int) -> bool:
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
        """Compute shortest path from start to goal using BFS (for validation/reference only)."""
        traps = self.trap_set if avoid_traps else set()
        if self.start in traps or self.goal in traps:
            return None

        queue: deque[Tuple[int, int]] = deque([self.start])
        parents: Dict[Tuple[int, int], Optional[Tuple[int, int]]] = {self.start: None}

        while queue:
            r, c = queue.popleft()
            if (r, c) == self.goal:
                path: List[Tuple[int, int]] = []
                cur: Optional[Tuple[int, int]] = (r, c)
                while cur is not None:
                    path.append(cur)
                    cur = parents[cur]
                path.reverse()
                return path

            for action, (dr, dc) in ACTION_DELTAS.items():
                if not self.walls[r][c][action]:
                    nr, nc = r + dr, c + dc
                    if (
                        self.in_bounds(nr, nc)
                        and (nr, nc) not in parents
                        and (nr, nc) not in traps
                    ):
                        parents[(nr, nc)] = (r, c)
                        queue.append((nr, nc))

        return None

    def to_dict(self) -> Dict[str, Any]:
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


def generate_maze(
    height: Optional[int] = None,
    width: Optional[int] = None,
    num_traps: Optional[int] = None,
    difficulty: str = "medium",
    seed: int = 42,
    extra_braid_ratio: float = 0.08,
) -> Maze:
    """
    Generate a solvable H x W maze using Randomized Depth-First Search (DFS),
    validate a safe BFS path, place traps strictly off that safe path,
    and re-verify solvability.
    """
    preset = DIFFICULTY_PRESETS.get(difficulty, DIFFICULTY_PRESETS["medium"])
    h = int(height if height is not None else preset["height"])
    w = int(width if width is not None else preset["width"])
    target_traps = int(num_traps if num_traps is not None else preset["num_traps"])

    if h < 3 or w < 3:
        raise ValueError("Maze dimensions must be at least 3x3.")
    if target_traps < 0:
        raise ValueError("Number of traps must be non-negative.")

    rng = random.Random(seed)

    # Start with all 4 walls closed on every cell
    walls: List[List[List[bool]]] = [
        [[True, True, True, True] for _ in range(w)] for _ in range(h)
    ]
    visited: List[List[bool]] = [[False for _ in range(w)] for _ in range(h)]

    # Iterative Randomized DFS from (0, 0)
    start_r, start_c = 0, 0
    stack: List[Tuple[int, int]] = [(start_r, start_c)]
    visited[start_r][start_c] = True

    while stack:
        r, c = stack[-1]
        neighbors: List[Tuple[int, int, int]] = []
        for action, (dr, dc) in ACTION_DELTAS.items():
            nr, nc = r + dr, c + dc
            if 0 <= nr < h and 0 <= nc < w and not visited[nr][nc]:
                neighbors.append((action, nr, nc))

        if neighbors:
            action, nr, nc = rng.choice(neighbors)
            walls[r][c][action] = False
            walls[nr][nc][OPPOSITE_ACTION[action]] = False
            visited[nr][nc] = True
            stack.append((nr, nc))
        else:
            stack.pop()

    # Optional light braiding: open a few dead-end walls so multiple routes exist
    # (makes Q-Learning vs SARSA risk/path comparison more interesting while staying maze-like)
    if extra_braid_ratio > 0:
        internal_walls: List[Tuple[int, int, int, int, int]] = []
        for r in range(h):
            for c in range(w):
                if c + 1 < w and walls[r][c][1]:
                    internal_walls.append((r, c, 1, r, c + 1))
                if r + 1 < h and walls[r][c][2]:
                    internal_walls.append((r, c, 2, r + 1, c))
        rng.shuffle(internal_walls)
        to_open = int(len(internal_walls) * extra_braid_ratio)
        for r, c, action, nr, nc in internal_walls[:to_open]:
            walls[r][c][action] = False
            walls[nr][nc][OPPOSITE_ACTION[action]] = False

    start = (0, 0)
    goal = (h - 1, w - 1)

    sig = f"{h}x{w}-t{target_traps}-s{seed}-{difficulty}"
    digest = hashlib.sha256(sig.encode("utf-8")).hexdigest()[:8]
    maze_id = f"maze-{h}x{w}-s{seed}-{digest}"

    maze = Maze(
        maze_id=maze_id,
        height=h,
        width=w,
        seed=seed,
        difficulty=difficulty,
        start=start,
        goal=goal,
        walls=walls,
        traps=[],
    )

    # Step 5: Compute safe BFS path before placing traps
    initial_bfs = maze.find_safe_path_bfs(avoid_traps=False)
    if initial_bfs is None:
        raise RuntimeError("Generated maze is unexpectedly unsolvable.")

    safe_cells = set(initial_bfs)
    safe_cells.add(start)
    safe_cells.add(goal)

    # Step 6: Place traps strictly outside the safe BFS path
    candidates = [
        (r, c)
        for r in range(h)
        for c in range(w)
        if (r, c) not in safe_cells
    ]
    rng.shuffle(candidates)
    placed_traps = candidates[: min(target_traps, len(candidates))]
    maze.traps = sorted(placed_traps)

    # Step 7: Re-verify solvability with traps placed
    verified_bfs = maze.find_safe_path_bfs(avoid_traps=True)
    if verified_bfs is None:
        raise RuntimeError("Maze became unsolvable after trap placement.")

    maze.bfs_path = verified_bfs
    maze.solvable = True
    return maze
