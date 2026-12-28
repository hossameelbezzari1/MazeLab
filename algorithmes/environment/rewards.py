"""
===============================================================================
Module des récompenses — `algorithmes/environment/rewards.py`
===============================================================================
Définit la fonction de récompense R(s, a, s') du processus de décision markovien
(MDP) pour MazeLab :
- Pas normal      : -1   (encourage l'agent à trouver le chemin le plus court)
- Collision mur   : -5   (pénalise les mouvements invalides sans terminer)
- Piège           : -100 (pénalité forte + fin immédiate de l'épisode)
- Sortie (Goal)   : +100 (récompense finale + fin de l'épisode réussie)
===============================================================================
"""
from __future__ import annotations

from typing import Tuple

from config.settings import RewardConfig


def compute_step_reward(
    *,
    hit_wall: bool,
    is_goal: bool,
    hit_trap: bool,
    rewards: RewardConfig,
) -> Tuple[float, bool, bool, bool, str]:
    """
    Calcule la récompense et le statut terminal pour une transition (s, a -> s').

    Paramètres
    ----------
    hit_wall : bool
        True si l'agent a tenté de traverser un mur ou de sortir de la grille.
    is_goal : bool
        True si l'agent vient d'atteindre la cellule de sortie.
    hit_trap : bool
        True si l'agent est tombé sur une cellule piège.
    rewards : RewardConfig
        Configuration des valeurs numériques des récompenses et pénalités.

    Retourne
    --------
    Tuple[float, bool, bool, bool, str]
        (reward, terminated, success, hit_trap, event)
    """
    # Cas 1 : Collision contre un mur -> l'agent reste sur place et reçoit la pénalité mur
    if hit_wall:
        return float(rewards.wall), False, False, False, "wall"

    # Cas 2 : Sortie atteinte -> récompense positive et fin réussie de l'épisode
    if is_goal:
        return float(rewards.goal), True, True, False, "goal"

    # Cas 3 : Piège déclenché -> forte pénalité négative et fin de l'épisode
    if hit_trap:
        return float(rewards.trap), True, False, True, "trap"

    # Cas 4 : Déplacement valide sur une case libre -> petit coût par pas (-1)
    return float(rewards.step), False, False, False, "move"


__all__ = ["RewardConfig", "compute_step_reward"]
