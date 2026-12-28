"""
===============================================================================
Expériences sur les récompenses — `algorithmes/experiments/reward_experiments.py`
===============================================================================
Fournit une interface dédiée aux études d'impact de la fonction de récompense
(reward shaping) : variation de la pénalité de piège (`trap_penalty`) ou du
coût par pas (`step_reward`), en s'appuyant sur `run_hyperparameter_experiment`.
===============================================================================
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

from algorithmes.environment.maze import Maze
from algorithmes.environment.rewards import RewardConfig
from algorithmes.experiments.hyperparameters import run_hyperparameter_experiment


def run_reward_experiment(
    maze: Maze,
    reward_parameter: str = "trap_penalty",
    values: Optional[List[float]] = None,
    algorithms: Optional[List[str]] = None,
    seeds: Optional[List[int]] = None,
    episodes: int = 800,
    max_steps: int = 300,
    base_alpha: float = 0.10,
    base_gamma: float = 0.99,
    base_epsilon: float = 0.15,
    base_rewards: Optional[RewardConfig] = None,
) -> Dict[str, Any]:
    """
    Exécute une étude contrôlée sur un paramètre de récompense (`trap_penalty` ou `step_reward`).

    Paramètres
    ----------
    maze : Maze
        Labyrinthe de référence.
    reward_parameter : str
        `"trap_penalty"` (par défaut) ou `"step_reward"`.
    values : Optional[List[float]]
        Valeurs à tester (par défaut `[-20, -50, -100]` ou `[-0.5, -1.0, -2.0]`).

    Retourne
    --------
    Dict[str, Any]
        Rapport d'expérience au même format que `run_hyperparameter_experiment`.
    """
    if reward_parameter not in ("trap_penalty", "step_reward"):
        raise ValueError(
            f"Unsupported reward parameter: {reward_parameter}. "
            "Expected 'trap_penalty' or 'step_reward'."
        )
    default_values = (
        [-20.0, -50.0, -100.0]
        if reward_parameter == "trap_penalty"
        else [-0.5, -1.0, -2.0]
    )
    return run_hyperparameter_experiment(
        maze=maze,
        parameter=reward_parameter,
        values=values or default_values,
        algorithms=algorithms,
        seeds=seeds,
        episodes=episodes,
        max_steps=max_steps,
        base_alpha=base_alpha,
        base_gamma=base_gamma,
        base_epsilon=base_epsilon,
        base_rewards=base_rewards,
    )
