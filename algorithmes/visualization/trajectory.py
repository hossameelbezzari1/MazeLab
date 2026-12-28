"""
===============================================================================
Utilitaires de trajectoire — `algorithmes/visualization/trajectory.py`
===============================================================================
Normalise les étapes d'une trajectoire d'agent (position, action, récompense,
numéro de pas et événement) afin qu'elles puissent être rejouées directement
dans la scène 3D (mode « Avant » / « Après ») ou tracées dans les notebooks.
===============================================================================
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple


def make_trajectory_step(
    *,
    row: int,
    col: int,
    action: Optional[int],
    reward: float,
    steps: int,
    event: str,
) -> Dict[str, Any]:
    """
    Construit un dictionnaire normalisé représentant une étape de trajectoire.

    Paramètres
    ----------
    row, col : int
        Coordonnées de l'agent après l'action.
    action : Optional[int]
        Indice de l'action exécutée (0..3), ou `None` pour l'état initial `"start"`.
    reward : float
        Récompense reçue sur cette transition.
    steps : int
        Compteur cumulatif de pas depuis le début de l'épisode.
    event : str
        Type d'événement (`"start"`, `"move"`, `"wall"`, `"trap"`, `"goal"`, `"truncated"`).

    Retourne
    --------
    Dict[str, Any]
        Étape prête à être sérialisée en JSON pour le frontend.
    """
    return {
        "row": int(row),
        "col": int(col),
        "action": int(action) if action is not None else None,
        "reward": float(reward),
        "steps": int(steps),
        "event": str(event),
    }


def trajectory_to_positions(trajectory: List[Dict[str, Any]]) -> List[Tuple[int, int]]:
    """Extrait la liste ordonnée des couples `(row, col)` d'une trajectoire enregistrée."""
    return [(int(step["row"]), int(step["col"])) for step in trajectory]
