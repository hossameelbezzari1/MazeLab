"""
===============================================================================
Agent Q-Learning (Off-Policy TD) — `algorithmes/agents/q_learning.py`
===============================================================================
Implémente l'algorithme **Q-Learning tabulaire** (Watkins, 1989) :
- Algorithme **off-policy** : la mise à jour utilise toujours la meilleure action
  future estimée `max_{a'} Q(s', a')`, indépendamment de la politique d'exploration.
- Équation de mise à jour (Bellman / TD(0)) :
      Q(s, a) <- Q(s, a) + α * [ r + γ * max_{a'} Q(s', a') - Q(s, a) ]
- En cas d'état terminal (sortie ou piège), le terme futur vaut 0.
===============================================================================
"""
from __future__ import annotations

from typing import Optional

import numpy as np

from algorithmes.agents.policies import select_epsilon_greedy, select_greedy


class QLearningAgent:
    """Agent RL tabulaire utilisant Q-Learning (off-policy TD control)."""

    name = "q_learning"

    def __init__(
        self,
        num_states: int,
        num_actions: int = 4,
        alpha: float = 0.10,
        gamma: float = 0.99,
        epsilon: float = 0.15,
        seed: int = 42,
        initial_q_table: Optional[np.ndarray] = None,
    ) -> None:
        """
        Initialise la Q-table de dimensions `(num_states, num_actions)` et les
        hyperparamètres RL :
        - `alpha` (α)   : taux d'apprentissage (learning rate)
        - `gamma` (γ)   : facteur d'actualisation des récompenses futures
        - `epsilon` (ε) : taux d'exploration ε-greedy
        - `initial_q_table` : Q-table pré-entraînée optionnelle (pour le warm-start)
        """
        self.num_states = int(num_states)
        self.num_actions = int(num_actions)
        self.alpha = float(alpha)
        self.gamma = float(gamma)
        self.epsilon = float(epsilon)
        self.rng = np.random.default_rng(seed)

        if initial_q_table is not None:
            if initial_q_table.shape != (self.num_states, self.num_actions):
                raise ValueError(
                    f"Incompatible Q-table shape {initial_q_table.shape}, "
                    f"expected {(self.num_states, self.num_actions)}."
                )
            self.q_table = initial_q_table.astype(np.float64, copy=True)
        else:
            # Initialisation standard à zéro de la matrice Q(s, a)
            self.q_table = np.zeros((self.num_states, self.num_actions), dtype=np.float64)

    def select_action(
        self,
        state: int,
        explore: bool = True,
        epsilon_override: Optional[float] = None,
    ) -> int:
        """Choisit une action selon la politique ε-greedy (entraînement) ou greedy (évaluation)."""
        if not explore:
            return select_greedy(self.q_table[state], self.rng)
        eps = self.epsilon if epsilon_override is None else float(epsilon_override)
        return select_epsilon_greedy(self.q_table[state], eps, self.rng)

    def update(
        self,
        state: int,
        action: int,
        reward: float,
        next_state: int,
        terminated: bool,
    ) -> float:
        """
        Met à jour Q(state, action) selon la règle off-policy Q-Learning.

        Retourne
        --------
        float
            Erreur TD (td_error = cible - valeur actuelle) pour suivi éventuel.
        """
        # Bootstrap off-policy : max sur toutes les actions possibles depuis next_state
        bootstrap = 0.0 if terminated else float(np.max(self.q_table[next_state]))
        td_target = float(reward) + self.gamma * bootstrap
        td_error = td_target - float(self.q_table[state, action])
        self.q_table[state, action] += self.alpha * td_error
        return td_error

    def reset_q_table(self) -> None:
        """Remet toutes les valeurs de la Q-table à zéro."""
        self.q_table.fill(0.0)
