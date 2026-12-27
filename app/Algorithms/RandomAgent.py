from __future__ import annotations

import numpy as np


class RandomAgent:
    """Baseline agent choosing uniformly among the 4 actions, with no memory or learning."""

    name = "random"

    def __init__(self, num_actions: int = 4, seed: int = 42) -> None:
        self.num_actions = int(num_actions)
        self.rng = np.random.default_rng(seed)

    def select_action(self, state: int, explore: bool = True) -> int:
        _ = state, explore
        return int(self.rng.integers(0, self.num_actions))
