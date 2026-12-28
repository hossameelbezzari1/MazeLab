"""
===============================================================================
Générateur procédural de labyrinthes — `algorithmes/environment/generator.py`
===============================================================================
Génère des labyrinthes reproductibles (grâce au `seed`) et garantis résolubles :
1. Creuse un labyrinthe parfait via **Randomized DFS (Recursive Backtracker)**.
2. Ouvre quelques murs internes supplémentaires (`extra_braid_ratio`) pour créer
   des chemins alternatifs et rendre la comparaison Q-Learning vs SARSA intéressante.
3. Place les pièges uniquement en dehors du chemin sûr trouvé par BFS.
4. Vérifie une seconde fois avec BFS que la sortie reste atteignable sans piège.
===============================================================================
"""
from __future__ import annotations

import hashlib
import random
from typing import List, Optional, Tuple

from algorithmes.environment.maze import ACTION_DELTAS, OPPOSITE_ACTION, Maze
from config.settings import DIFFICULTY_PRESETS


def generate_maze(
    height: Optional[int] = None,
    width: Optional[int] = None,
    num_traps: Optional[int] = None,
    difficulty: str = "medium",
    seed: int = 42,
    extra_braid_ratio: float = 0.08,
) -> Maze:
    """
    Génère un labyrinthe H × W résoluble et reproductible.

    Paramètres
    ----------
    height, width : Optional[int]
        Dimensions de la grille (par défaut prises depuis `DIFFICULTY_PRESETS`).
    num_traps : Optional[int]
        Nombre de cellules pièges à placer hors du chemin sûr.
    difficulty : str
        Niveau prédéfini : `"easy"` (8×8), `"medium"` (10×10), `"hard"` (12×12) ou `"custom"`.
    seed : int
        Graine aléatoire assurant la reproductibilité exacte du labyrinthe.
    extra_braid_ratio : float
        Pourcentage de murs internes ouverts après le DFS pour introduire des boucles.

    Retourne
    --------
    Maze
        Instance complète avec murs, pièges, chemin BFS de référence et `solvable=True`.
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

    # Étape 1 : Initialiser toutes les cellules avec les 4 murs fermés [H, D, B, G]
    walls: List[List[List[bool]]] = [
        [[True, True, True, True] for _ in range(w)] for _ in range(h)
    ]
    visited: List[List[bool]] = [[False for _ in range(w)] for _ in range(h)]

    # Étape 2 : Parcours en profondeur aléatoire (Randomized DFS) depuis (0, 0)
    start_r, start_c = 0, 0
    stack: List[Tuple[int, int]] = [(start_r, start_c)]
    visited[start_r][start_c] = True

    while stack:
        r, c = stack[-1]
        # Chercher les voisins non encore visités
        neighbors: List[Tuple[int, int, int]] = []
        for action, (dr, dc) in ACTION_DELTAS.items():
            nr, nc = r + dr, c + dc
            if 0 <= nr < h and 0 <= nc < w and not visited[nr][nc]:
                neighbors.append((action, nr, nc))

        if neighbors:
            # Choisir un voisin aléatoire et abattre le mur entre les deux cellules
            action, nr, nc = rng.choice(neighbors)
            walls[r][c][action] = False
            walls[nr][nc][OPPOSITE_ACTION[action]] = False
            visited[nr][nc] = True
            stack.append((nr, nc))
        else:
            # Impasse : retour en arrière (backtracking)
            stack.pop()

    # Étape 3 : Ouvrir quelques murs internes pour créer des chemins multiples (braiding)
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

    # Identifiant unique et déterministe basé sur les paramètres du labyrinthe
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

    # Étape 4 : Trouver un premier chemin BFS pour protéger le couloir de solution
    initial_bfs = maze.find_safe_path_bfs(avoid_traps=False)
    if initial_bfs is None:
        raise RuntimeError("Generated maze is unexpectedly unsolvable.")

    safe_cells = set(initial_bfs)
    safe_cells.add(start)
    safe_cells.add(goal)

    # Étape 5 : Placer les pièges uniquement sur des cases hors du chemin sûr
    candidates = [
        (r, c)
        for r in range(h)
        for c in range(w)
        if (r, c) not in safe_cells
    ]
    rng.shuffle(candidates)
    maze.traps = sorted(candidates[: min(target_traps, len(candidates))])

    # Étape 6 : Validation finale par BFS en évitant tous les pièges
    verified_bfs = maze.find_safe_path_bfs(avoid_traps=True)
    if verified_bfs is None:
        raise RuntimeError("Maze became unsolvable after trap placement.")

    maze.bfs_path = verified_bfs
    maze.solvable = True
    return maze
