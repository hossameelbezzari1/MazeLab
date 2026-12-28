"""
===============================================================================
Tests de généralisation — `algorithmes/experiments/generalization.py`
===============================================================================
Évalue la capacité d'un agent RL tabulaire à transférer ce qu'il a appris vers
un nouveau labyrinthe de même taille (défi bonus de la section 7) :

- **Test A (In-domain)**    : Évaluation sur le labyrinthe source d'entraînement.
- **Test B (Zero-shot)**    : Réutilisation directe de la Q-table sur un nouveau
                              labyrinthe sans ré-entraînement (montre la limite
                              du RL tabulaire pur).
- **Test C (From scratch)** : Nouvel entraînement complet depuis Q = 0 sur le
                              nouveau labyrinthe.
- **Test D (Warm start)**   : Ré-entraînement sur le nouveau labyrinthe en
                              partant de la Q-table apprise sur le labyrinthe source.
===============================================================================
"""
from __future__ import annotations

from typing import Any, Dict, Optional, Tuple

import numpy as np

from algorithmes.environment.generator import generate_maze
from algorithmes.environment.maze import Maze
from algorithmes.environment.rewards import RewardConfig
from algorithmes.evaluation.evaluator import evaluate_policy
from algorithmes.training.trainer import train_agent_sync


def run_generalization_tests(
    source_maze: Maze,
    algorithm: str = "q_learning",
    source_q_table: Optional[np.ndarray] = None,
    new_maze_seed: int = 999,
    alpha: float = 0.10,
    gamma: float = 0.99,
    epsilon: float = 0.15,
    episodes: int = 800,
    max_steps: int = 300,
    seed: int = 42,
    rewards: Optional[RewardConfig] = None,
) -> Tuple[Maze, Dict[str, Any]]:
    """
    Exécute les 4 scénarios de généralisation (A, B, C, D) entre `source_maze`
    et un nouveau labyrinthe généré avec `new_maze_seed`.

    Retourne
    --------
    Tuple[Maze, Dict[str, Any]]
        - Le nouveau labyrinthe cible (`target_maze`).
        - Le rapport comparatif des 4 tests (`A_in_domain`, `B_zero_shot`,
          `C_from_scratch`, `D_warm_start`).
    """
    reward_cfg = rewards or RewardConfig()

    # Utiliser la Q-table source fournie ou entraîner d'abord l'agent sur le labyrinthe source
    if source_q_table is not None and source_q_table.shape == (source_maze.num_states, 4):
        q_source = source_q_table.copy()
    else:
        q_source, _ = train_agent_sync(
            maze=source_maze,
            algorithm=algorithm,
            alpha=alpha,
            gamma=gamma,
            epsilon=epsilon,
            episodes=episodes,
            max_steps=max_steps,
            seed=seed,
            rewards=reward_cfg,
        )

    # Générer un second labyrinthe résoluble de même dimensions mais avec une seed différente
    target_maze = generate_maze(
        height=source_maze.height,
        width=source_maze.width,
        num_traps=len(source_maze.traps),
        difficulty=source_maze.difficulty,
        seed=new_maze_seed,
    )

    # Test A : Performance sur le labyrinthe d'origine (référence)
    test_a = evaluate_policy(
        maze=source_maze,
        algorithm=algorithm,
        q_table=q_source,
        episodes=30,
        max_steps=max_steps,
        rewards=reward_cfg,
        seed=seed + 100,
        record_trajectory=False,
    )

    # Test B : Transfert zero-shot (même Q-table sur le nouveau labyrinthe sans ré-entraîner)
    test_b = evaluate_policy(
        maze=target_maze,
        algorithm=algorithm,
        q_table=q_source,
        episodes=30,
        max_steps=max_steps,
        rewards=reward_cfg,
        seed=seed + 200,
        record_trajectory=False,
    )

    # Test C : Apprentissage depuis zéro sur le nouveau labyrinthe
    _, train_c = train_agent_sync(
        maze=target_maze,
        algorithm=algorithm,
        alpha=alpha,
        gamma=gamma,
        epsilon=epsilon,
        episodes=episodes,
        max_steps=max_steps,
        seed=seed + 300,
        rewards=reward_cfg,
        initial_q_table=None,
    )

    # Test D : Apprentissage avec warm-start (initialisation depuis q_source)
    _, train_d = train_agent_sync(
        maze=target_maze,
        algorithm=algorithm,
        alpha=alpha,
        gamma=gamma,
        epsilon=epsilon,
        episodes=episodes,
        max_steps=max_steps,
        seed=seed + 300,
        rewards=reward_cfg,
        initial_q_table=q_source,
    )

    report = {
        "algorithm": algorithm,
        "source_maze_id": source_maze.maze_id,
        "target_maze_id": target_maze.maze_id,
        "target_maze_seed": new_maze_seed,
        "tests": {
            "A_in_domain": test_a,
            "B_zero_shot": test_b,
            "C_from_scratch": {
                **train_c["evaluation"],
                "convergence_episode": train_c["convergence_episode"],
                "duration_sec": train_c["duration_sec"],
            },
            "D_warm_start": {
                **train_d["evaluation"],
                "convergence_episode": train_d["convergence_episode"],
                "duration_sec": train_d["duration_sec"],
            },
        },
    }
    return target_maze, report
