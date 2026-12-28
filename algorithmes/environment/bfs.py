"""
===============================================================================
Module BFS (Breadth-First Search) — `algorithmes/environment/bfs.py`
===============================================================================
Implémente le parcours en largeur (BFS) pour calculer le plus court chemin sûr
entre le départ et la sortie.

Important :
Le BFS n'est JAMAIS utilisé par les agents RL pour naviguer. Il sert uniquement à :
1. Garantir qu'un labyrinthe généré est toujours résoluble sans passer par un piège.
2. Fournir la longueur optimale de référence (`bfs_length`) pour mesurer l'écart
   d'optimalité (`optimality_gap`) des agents Q-Learning et SARSA.
===============================================================================
"""
from __future__ import annotations

from collections import deque
from typing import TYPE_CHECKING, Dict, List, Optional, Tuple

if TYPE_CHECKING:
    from algorithmes.environment.maze import Maze


def find_safe_path_bfs(
    maze: "Maze",
    avoid_traps: bool = True,
) -> Optional[List[Tuple[int, int]]]:
    """
    Recherche le plus court chemin entre `maze.start` et `maze.goal` via BFS.

    Paramètres
    ----------
    maze : Maze
        Instance du labyrinthe contenant la grille, les murs et les pièges.
    avoid_traps : bool, par défaut True
        Si True, les cellules contenant un piège sont interdites lors du parcours.

    Retourne
    --------
    Optional[List[Tuple[int, int]]]
        Liste ordonnée des coordonnées (row, col) du départ à la sortie,
        ou `None` s'il n'existe aucun chemin valide.
    """
    from algorithmes.environment.maze import ACTION_DELTAS

    traps = maze.trap_set if avoid_traps else set()
    if maze.start in traps or maze.goal in traps:
        return None

    # File FIFO pour explorer la grille couche par couche (distance croissante)
    queue: deque[Tuple[int, int]] = deque([maze.start])
    # Dictionnaire des parents pour reconstruire le chemin une fois la sortie atteinte
    parents: Dict[Tuple[int, int], Optional[Tuple[int, int]]] = {maze.start: None}

    while queue:
        r, c = queue.popleft()

        # Sortie trouvée : on remonte les parents pour reconstruire le chemin optimal
        if (r, c) == maze.goal:
            path: List[Tuple[int, int]] = []
            cur: Optional[Tuple[int, int]] = (r, c)
            while cur is not None:
                path.append(cur)
                cur = parents[cur]
            path.reverse()
            return path

        # Explorer les 4 directions (Haut, Droite, Bas, Gauche) si aucun mur ne bloque
        for action, (dr, dc) in ACTION_DELTAS.items():
            if not maze.walls[r][c][action]:
                nr, nc = r + dr, c + dc
                if (
                    maze.in_bounds(nr, nc)
                    and (nr, nc) not in parents
                    and (nr, nc) not in traps
                ):
                    parents[(nr, nc)] = (r, c)
                    queue.append((nr, nc))

    # Aucun chemin sûr n'a été trouvé
    return None
