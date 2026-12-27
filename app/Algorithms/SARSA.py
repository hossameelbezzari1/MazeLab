from __future__ import annotations

from typing import Optional

import numpy as np

from app.Algorithms.EpsilonGreedy import select_epsilon_greedy, select_greedy


class SARSAAgent:
    """
    Tabular SARSA (on-policy TD control).

    Q(s, a) <- Q(s, a) + alpha * [r + gamma * Q(s', a') - Q(s, a)]
    Terminal states have zero future value; truncated episodes preserve bootstrapping.
    """

    name = "sarsa"

    def __init__(
        self,
        num_states: int,
        num_actions: int = 4,
        alpha: float = 0.10,
        gamma: float = 0.90,
        epsilon: float = 0.15,
        seed: int = 42,
        initial_q_table: Optional[np.ndarray] = None,
    ) -> None:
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
            self.q_table = np.zeros((self.num_states, self.num_actions), dtype=np.float64)

    def select_action(
        self,
        state: int,
        explore: bool = True,
        epsilon_override: Optional[float] = None,
    ) -> int:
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
        """Apply one SARSA update using the actually chosen next_action and return TD error."""
        bootstrap = 0.0 if terminated else float(self.q_table[next_state, next_action])
        td_target = float(reward) + self.gamma * bootstrap
        td_error = td_target - float(self.q_table[state, action])
        self.q_table[state, action] += self.alpha * td_error
        return td_error

    def reset_q_table(self) -> None:
        self.q_table.fill(0.0)
