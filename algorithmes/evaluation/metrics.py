"""
===============================================================================
Calcul des métriques d'évaluation — `algorithmes/evaluation/metrics.py`
===============================================================================
Agrège les compteurs bruts d'une campagne d'évaluation en indicateurs clés :
- `success_rate`      : Pourcentage d'épisodes atteignant la sortie
- `trap_rate`         : Pourcentage d'épisodes terminés dans un piège
- `truncation_rate`   : Pourcentage d'épisodes arrêtés par limite de pas (boucles)
- `avg_steps_success` : Nombre moyen de pas sur les épisodes réussis
- `optimality_gap`    : Écart par rapport au chemin minimal BFS (`avg_steps - bfs`)
- `avg_reward`        : Récompense cumulée moyenne par épisode
===============================================================================
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

import numpy as np


def summarize_evaluation_metrics(
    *,
    maze_id: str,
    algorithm: str,
    trained: bool,
    episodes: int,
    successes: int,
    traps: int,
    truncations: int,
    all_steps: List[int],
    success_steps: List[int],
    all_rewards: List[float],
    bfs_length: int,
    trajectory: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Synthétise les résultats d'évaluation dans un dictionnaire prêt pour l'API et les rapports.
    """
    success_rate = (successes / episodes) * 100.0 if episodes > 0 else 0.0
    trap_rate = (traps / episodes) * 100.0 if episodes > 0 else 0.0
    truncation_rate = (truncations / episodes) * 100.0 if episodes > 0 else 0.0

    avg_steps_success: Optional[float] = (
        float(np.mean(success_steps)) if success_steps else None
    )
    avg_steps_all = float(np.mean(all_steps)) if all_steps else 0.0
    avg_reward = float(np.mean(all_rewards)) if all_rewards else 0.0

    # Écart d'optimalité = 0.0 signifie que l'agent suit exactement le plus court chemin BFS
    optimality_gap: Optional[float] = (
        round(avg_steps_success - bfs_length, 3)
        if avg_steps_success is not None
        else None
    )

    return {
        "maze_id": maze_id,
        "algorithm": algorithm,
        "trained": trained,
        "episodes": episodes,
        "success_rate": round(success_rate, 2),
        "trap_rate": round(trap_rate, 2),
        "truncation_rate": round(truncation_rate, 2),
        "avg_steps_success": (
            round(avg_steps_success, 2) if avg_steps_success is not None else None
        ),
        "avg_steps_all": round(avg_steps_all, 2),
        "avg_reward": round(avg_reward, 2),
        "bfs_length": bfs_length,
        "optimality_gap": optimality_gap,
        "trajectory": trajectory,
    }
