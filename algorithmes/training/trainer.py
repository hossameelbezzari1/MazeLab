"""
===============================================================================
Boucle d'entraînement RL — `algorithmes/training/trainer.py`
===============================================================================
Orchestre l'entraînement synchrone épisode par épisode pour Q-Learning et SARSA :
- Gère éventuellement la décroissance linéaire d'epsilon (`epsilon_decay`).
- Applique la boucle spécifique à chaque algorithme :
  * **SARSA**      : choisit `a` avant la boucle, puis `(s', r)` et `a'` à chaque pas.
  * **Q-Learning** : choisit `a` à chaque pas et met à jour avec `max Q(s', ·)`.
- Mesure l'épisode de convergence (taux de succès glissant >= 90% sur 100 épisodes)
  et lance une évaluation finale gloutonne (ε = 0) sur la Q-table apprise.
===============================================================================
"""
from __future__ import annotations

import time
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

from algorithmes.agents.q_learning import QLearningAgent
from algorithmes.agents.sarsa import SARSAAgent
from algorithmes.environment.maze import Maze
from algorithmes.environment.maze_env import MazeEnv
from algorithmes.environment.rewards import RewardConfig
from algorithmes.evaluation.convergence import compute_convergence_episode
from algorithmes.evaluation.evaluator import evaluate_policy


def train_agent_sync(
    maze: Maze,
    algorithm: str,
    alpha: float = 0.10,
    gamma: float = 0.99,
    epsilon: float = 0.15,
    episodes: int = 2000,
    max_steps: int = 300,
    seed: int = 42,
    rewards: Optional[RewardConfig] = None,
    epsilon_decay: bool = False,
    epsilon_min: float = 0.05,
    initial_q_table: Optional[np.ndarray] = None,
) -> Tuple[np.ndarray, Dict[str, Any]]:
    """
    Entraîne un agent Q-Learning ou SARSA sur `maze` pendant `episodes` épisodes.

    Paramètres
    ----------
    maze : Maze
        Labyrinthe d'entraînement.
    algorithm : str
        `"q_learning"` ou `"sarsa"`.
    alpha, gamma, epsilon : float
        Hyperparamètres RL (taux d'apprentissage, actualisation, exploration).
    episodes : int
        Nombre total d'épisodes d'entraînement.
    max_steps : int
        Nombre maximal de pas par épisode avant troncature.
    seed : int
        Graine aléatoire pour la reproductibilité.
    rewards : Optional[RewardConfig]
        Barème des récompenses/pénalités.
    epsilon_decay : bool
        Si True, fait décroître ε linéairement de 1.0 jusqu'à `epsilon_min`.
    epsilon_min : float
        Valeur plancher de ε lorsque `epsilon_decay=True`.
    initial_q_table : Optional[np.ndarray]
        Q-table initiale optionnelle (utilisée pour le transfert / warm-start).

    Retourne
    --------
    Tuple[np.ndarray, Dict[str, Any]]
        - Une copie de la Q-table entraînée `(num_states, 4)`.
        - Un dictionnaire contenant la durée, l'épisode de convergence, les
          métriques par épisode et le résumé d'évaluation finale.
    """
    t0 = time.perf_counter()
    reward_cfg = rewards or RewardConfig()
    env = MazeEnv(maze=maze, rewards=reward_cfg, max_steps=max_steps)

    # Instancier l'agent demandé (Q-Learning off-policy ou SARSA on-policy)
    if algorithm == "q_learning":
        agent: QLearningAgent | SARSAAgent = QLearningAgent(
            num_states=maze.num_states,
            num_actions=4,
            alpha=alpha,
            gamma=gamma,
            epsilon=epsilon,
            seed=seed,
            initial_q_table=initial_q_table,
        )
    elif algorithm == "sarsa":
        agent = SARSAAgent(
            num_states=maze.num_states,
            num_actions=4,
            alpha=alpha,
            gamma=gamma,
            epsilon=epsilon,
            seed=seed,
            initial_q_table=initial_q_table,
        )
    else:
        raise ValueError(f"Unsupported training algorithm: {algorithm}")

    episode_metrics: List[Dict[str, Any]] = []
    success_flags: List[bool] = []

    for ep in range(1, episodes + 1):
        # Calculer le taux d'exploration courant (fixe ou décroissance linéaire)
        if epsilon_decay:
            frac = (ep - 1) / max(1, episodes - 1)
            cur_eps = max(epsilon_min, 1.0 - frac * (1.0 - epsilon_min))
        else:
            cur_eps = epsilon

        state, _ = env.reset(seed=seed + ep)
        ep_reward = 0.0
        ep_steps = 0
        terminated = False
        truncated = False
        last_info: Dict[str, Any] = {"success": False, "hit_trap": False}

        if isinstance(agent, SARSAAgent):
            # Boucle SARSA (on-policy) : l'action suivante a' est choisie avant la mise à jour
            action = agent.select_action(state, explore=True, epsilon_override=cur_eps)
            while not (terminated or truncated):
                next_state, reward, terminated, truncated, info = env.step(action)
                next_action = agent.select_action(
                    next_state, explore=True, epsilon_override=cur_eps
                )
                agent.update(state, action, reward, next_state, next_action, terminated)
                state = next_state
                action = next_action
                ep_reward += reward
                ep_steps += 1
                last_info = info
        else:
            # Boucle Q-Learning (off-policy) : mise à jour directe avec max_{a'} Q(s', a')
            while not (terminated or truncated):
                action = agent.select_action(state, explore=True, epsilon_override=cur_eps)
                next_state, reward, terminated, truncated, info = env.step(action)
                agent.update(state, action, reward, next_state, terminated)
                state = next_state
                ep_reward += reward
                ep_steps += 1
                last_info = info

        # Enregistrer les métriques de l'épisode terminé
        success = bool(last_info["success"])
        success_flags.append(success)
        episode_metrics.append(
            {
                "episode": ep,
                "steps": ep_steps,
                "reward": round(ep_reward, 2),
                "success": success,
                "terminated": terminated,
                "truncated": truncated,
                "hit_trap": bool(last_info["hit_trap"]),
                "epsilon": round(cur_eps, 4),
            }
        )

    env.close()
    duration_sec = round(time.perf_counter() - t0, 4)

    # Détecter l'épisode de convergence et évaluer la politique gloutonne (ε = 0)
    convergence_ep = compute_convergence_episode(success_flags, window=100, threshold=0.90)
    eval_summary = evaluate_policy(
        maze=maze,
        algorithm=algorithm,
        q_table=agent.q_table,
        episodes=30,
        max_steps=max_steps,
        rewards=reward_cfg,
        seed=seed + 10_000,
        record_trajectory=True,
    )

    return agent.q_table.copy(), {
        "duration_sec": duration_sec,
        "convergence_episode": convergence_ep,
        "episodes": episode_metrics,
        "evaluation": eval_summary,
    }
