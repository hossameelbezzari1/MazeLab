"""
===============================================================================
Agent SARSA (On-Policy TD) — `algorithmes/agents/sarsa.py`
===============================================================================
Implémente l'algorithme **SARSA tabulaire** (State-Action-Reward-State-Action) :
- Algorithme **on-policy** : la mise à jour utilise l'action `a'` RÉELLEMENT
  sélectionnée par la politique ε-greedy dans l'état suivant `s'`.
- Équation de mise à jour :
      Q(s, a) <- Q(s, a) + α * [ r + γ * Q(s', a') - Q(s, a) ]
- Contrairement à Q-Learning, SARSA intègre le risque d'exploration près des
  pièges et tend à apprendre des trajectoires plus prudentes.
===============================================================================
"""
from __future__ import annotations

from typing import Optional

import numpy as np

from algorithmes.agents.policies import select_epsilon_greedy, select_greedy


class SARSAAgent:
    """Agent RL tabulaire utilisant SARSA (on-policy TD control)."""

    name = "sarsa"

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
        Initialise la Q-table `(num_states, num_actions)` et les hyperparamètres :
        - `alpha` (α)   : taux d'apprentissage
        - `gamma` (γ)   : facteur d'actualisation (0.99 recommandé sur grands labyrinthes)
        - `epsilon` (ε) : taux d'exploration ε-greedy
        - `initial_q_table` : Q-table pré-entraînée optionnelle (warm-start)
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
        next_action: int,
        terminated: bool,
    ) -> float:
        """
        Met à jour Q(state, action) selon la règle on-policy SARSA en utilisant
        l'action suivante `next_action` effectivement choisie.

        Retourne
        --------
        float
            Erreur TD (td_error = cible - valeur actuelle).
        """
        # Bootstrap on-policy : valeur de la paire (next_state, next_action) choisie
        bootstrap = 0.0 if terminated else float(self.q_table[next_state, next_action])
        td_target = float(reward) + self.gamma * bootstrap
        td_error = td_target - float(self.q_table[state, action])
        self.q_table[state, action] += self.alpha * td_error
        return td_error

    def reset_q_table(self) -> None:
        """Remet toutes les valeurs de la Q-table à zéro."""
        self.q_table.fill(0.0)
