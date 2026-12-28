"""
===============================================================================
Évaluateur de politiques — `algorithmes/evaluation/evaluator.py`
===============================================================================
Évalue un agent (`random`, `q_learning` ou `sarsa`) sur plusieurs épisodes :
- **Aucune modification** de la Q-table (travaille sur une copie en lecture seule).
- **Politique purement gloutonne (ε = 0)** pour les agents entraînés afin de
  mesurer la qualité réelle de la politique apprise (mode « Après »).
- Enregistre la meilleure trajectoire réussie pour le replay 3D dans l'interface.
===============================================================================
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

import numpy as np

from algorithmes.agents.policies import select_greedy
from algorithmes.agents.random_agent import RandomAgent
from algorithmes.environment.maze import Maze
from algorithmes.environment.maze_env import MazeEnv
from algorithmes.environment.rewards import RewardConfig
from algorithmes.evaluation.metrics import summarize_evaluation_metrics
from algorithmes.visualization.trajectory import make_trajectory_step


def evaluate_policy(
    maze: Maze,
    algorithm: str,
    q_table: Optional[np.ndarray] = None,
    episodes: int = 50,
    max_steps: int = 300,
    rewards: Optional[RewardConfig] = None,
    seed: int = 42,
    record_trajectory: bool = True,
) -> Dict[str, Any]:
    """
    Évalue une politique sur `episodes` essais indépendants sans modifier la Q-table.

    Paramètres
    ----------
    maze : Maze
        Labyrinthe d'évaluation.
    algorithm : str
        `"random"`, `"q_learning"` ou `"sarsa"`.
    q_table : Optional[np.ndarray]
        Q-table apprise (ignorée si `algorithm == "random"`). Si `None` pour un
        agent RL, une Q-table nulle est utilisée et `trained=False` est renvoyé.
    episodes : int
        Nombre d'épisodes d'évaluation.
    max_steps : int
        Limite maximale de pas par épisode.
    rewards : Optional[RewardConfig]
        Barème des récompenses.
    seed : int
        Graine aléatoire pour la reproductibilité.
    record_trajectory : bool
        Si True, conserve la meilleure trajectoire pour la visualisation 3D.

    Retourne
    --------
    Dict[str, Any]
        Dictionnaire complet des métriques d'évaluation et de la trajectoire.
    """
    env = MazeEnv(maze=maze, rewards=rewards or RewardConfig(), max_steps=max_steps)
    rng = np.random.default_rng(seed)

    # Préparer l'agent aléatoire ou une copie immuable de la Q-table
    if algorithm == "random":
        random_agent: Optional[RandomAgent] = RandomAgent(num_actions=4, seed=seed)
        q_copy: Optional[np.ndarray] = None
    else:
        if q_table is None:
            q_copy = np.zeros((maze.num_states, 4), dtype=np.float64)
        else:
            if q_table.shape != (maze.num_states, 4):
                raise ValueError(
                    f"Q-table shape {q_table.shape} does not match maze size "
                    f"({maze.num_states}, 4)."
                )
            q_copy = q_table.copy()
        random_agent = None

    successes = 0
    traps = 0
    truncations = 0
    all_steps: List[int] = []
    success_steps: List[int] = []
    all_rewards: List[float] = []
    sample_trajectory: List[Dict[str, Any]] = []
    best_trajectory: Optional[List[Dict[str, Any]]] = None
    best_steps = max_steps + 1

    for ep in range(episodes):
        state, info = env.reset(seed=seed + ep)
        ep_reward = 0.0
        ep_steps = 0
        traj: List[Dict[str, Any]] = []

        # Enregistrer le point de départ si le suivi de trajectoire est actif
        if record_trajectory and (ep == 0 or best_trajectory is None):
            traj.append(
                make_trajectory_step(
                    row=info["row"],
                    col=info["col"],
                    action=None,
                    reward=0.0,
                    steps=0,
                    event="start",
                )
            )

        done = False
        last_info = info
        while not done:
            # Choix d'action : aléatoire pour RandomAgent, glouton (ε=0) sinon
            if algorithm == "random":
                assert random_agent is not None
                action = random_agent.select_action(state, explore=True)
            else:
                assert q_copy is not None
                action = select_greedy(q_copy[state], rng)

            next_state, reward, terminated, truncated, step_info = env.step(action)
            ep_reward += reward
            ep_steps += 1
            state = next_state
            last_info = step_info
            done = terminated or truncated

            if record_trajectory and (ep == 0 or best_trajectory is None):
                traj.append(
                    make_trajectory_step(
                        row=step_info["row"],
                        col=step_info["col"],
                        action=int(action),
                        reward=float(reward),
                        steps=ep_steps,
                        event=step_info["event"],
                    )
                )

        all_steps.append(ep_steps)
        all_rewards.append(ep_reward)

        # Comptabiliser l'issue de l'épisode (succès, piège ou limite de pas)
        if last_info["success"]:
            successes += 1
            success_steps.append(ep_steps)
            if record_trajectory and ep_steps < best_steps:
                best_steps = ep_steps
                best_trajectory = traj
        elif last_info["hit_trap"]:
            traps += 1
        else:
            truncations += 1

        if ep == 0 and record_trajectory:
            sample_trajectory = traj

    env.close()

    return summarize_evaluation_metrics(
        maze_id=maze.maze_id,
        algorithm=algorithm,
        trained=True if algorithm == "random" else (q_table is not None),
        episodes=episodes,
        successes=successes,
        traps=traps,
        truncations=truncations,
        all_steps=all_steps,
        success_steps=success_steps,
        all_rewards=all_rewards,
        bfs_length=maze.bfs_length,
        trajectory=best_trajectory if best_trajectory is not None else sample_trajectory,
    )
