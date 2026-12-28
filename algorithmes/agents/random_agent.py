"""
===============================================================================
Agent Aléatoire (Baseline) — `algorithmes/agents/random_agent.py`
===============================================================================
Agent de référence (mode « Avant apprentissage ») qui choisit ses actions
uniformément au hasard parmi les 4 directions, sans aucune mémoire ni Q-table.
Il permet de mesurer le gain réel apporté par Q-Learning et SARSA.
===============================================================================
"""
from __future__ import annotations

import numpy as np


class RandomAgent:
    """Agent aléatoire uniforme servant de baseline sans apprentissage."""

    name = "random"

    def __init__(self, num_actions: int = 4, seed: int = 42) -> None:
        """
        Paramètres
        ----------
        num_actions : int
            Nombre d'actions possibles (4 directions).
        seed : int
            Graine aléatoire pour la reproductibilité des évaluations.
        """
        self.num_actions = int(num_actions)
        self.rng = np.random.default_rng(seed)

    def select_action(self, state: int, explore: bool = True) -> int:
        """Ignore l'état courant et retourne une action aléatoire uniforme."""
        _ = state, explore
        return int(self.rng.integers(0, self.num_actions))
