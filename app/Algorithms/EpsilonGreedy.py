from __future__ import annotations

import numpy as np


def select_epsilon_greedy(
    q_row: np.ndarray,
    epsilon: float,
    rng: np.random.Generator,
) -> int:
    """
    Choose an action using an epsilon-greedy policy with uniform random tie-breaking.
    """
    num_actions = len(q_row)
    if rng.random() < epsilon:
        return int(rng.integers(0, num_actions))
    return select_greedy(q_row, rng)


def select_greedy(q_row: np.ndarray, rng: np.random.Generator) -> int:
    """
    Choose an action maximizing Q(s, a), breaking ties uniformly at random.
    """
    max_val = np.max(q_row)
    best_actions = np.flatnonzero(np.isclose(q_row, max_val, rtol=0.0, atol=1e-12))
    if len(best_actions) == 1:
        return int(best_actions[0])
    return int(rng.choice(best_actions))
