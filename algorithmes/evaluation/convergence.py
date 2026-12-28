"""
===============================================================================
Détection de convergence — `algorithmes/evaluation/convergence.py`
===============================================================================
Détermine à quel épisode un agent RL est considéré comme ayant convergé :
par défaut, le premier épisode où le taux de succès glissant sur une fenêtre
de `window=100` épisodes consécutifs atteint ou dépasse `threshold=90%`.
===============================================================================
"""
from __future__ import annotations

from typing import List, Optional


def compute_convergence_episode(
    successes: List[bool],
    window: int = 100,
    threshold: float = 0.90,
) -> Optional[int]:
    """
    Calcule l'indice (base 1) du premier épisode de convergence par fenêtre glissante.

    Paramètres
    ----------
    successes : List[bool]
        Historique booléen des succès (True = sortie atteinte) pour chaque épisode.
    window : int, par défaut 100
        Taille de la fenêtre glissante.
    threshold : float, par défaut 0.90
        Seuil minimal de taux de succès dans la fenêtre (0.90 = 90%).

    Retourne
    --------
    Optional[int]
        Numéro d'épisode de convergence, ou `None` si le seuil n'a jamais été atteint.
    """
    if len(successes) < window:
        return None

    # Initialiser la somme sur les `window` premiers épisodes en O(window)
    running_sum = sum(1 for s in successes[:window] if s)
    if running_sum / window >= threshold:
        return window

    # Faire glisser la fenêtre en O(1) par épisode
    for idx in range(window, len(successes)):
        running_sum += int(successes[idx]) - int(successes[idx - window])
        if running_sum / window >= threshold:
            return idx + 1

    return None
