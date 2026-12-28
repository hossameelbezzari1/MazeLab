"""
===============================================================================
Package principal de Machine Learning — MazeLab (`algorithmes/`)
===============================================================================
Ce package regroupe toute la logique d'Apprentissage par Renforcement (RL) du
projet MazeLab, découpée en 6 sous-packages correspondant aux étapes du pipeline :

1. `environment/`   : Représentation du labyrinthe, génération procédurale (DFS),
                      validation du chemin optimal (BFS), récompenses et
                      environnement Gymnasium (`MazeEnv`).
2. `agents/`        : Politiques de choix d'action (`greedy`, `epsilon-greedy`)
                      et les 3 agents (`RandomAgent`, `QLearningAgent`, `SARSAAgent`).
3. `training/`      : Boucle d'entraînement synchrone des agents RL (`train_agent_sync`).
4. `evaluation/`    : Évaluation gloutonne (ε = 0), calcul des métriques et
                      détection de l'épisode de convergence.
5. `experiments/`   : Études d'hyperparamètres, tests de récompenses et tests
                      de généralisation (in-domain, zero-shot, warm-start).
6. `visualization/` : Utilitaires de formatage des trajectoires pour le replay 3D.
===============================================================================
"""

from algorithmes.agents import (
    QLearningAgent,
    RandomAgent,
    SARSAAgent,
    select_epsilon_greedy,
    select_greedy,
)
from algorithmes.environment import (
    ACTION_DELTAS,
    OPPOSITE_ACTION,
    Maze,
    MazeEnv,
    RewardConfig,
    compute_step_reward,
    find_safe_path_bfs,
    generate_maze,
)
from algorithmes.evaluation import (
    compute_convergence_episode,
    evaluate_policy,
    summarize_evaluation_metrics,
)
from algorithmes.experiments import (
    run_generalization_tests,
    run_hyperparameter_experiment,
    run_reward_experiment,
)
from algorithmes.training import train_agent_sync
from algorithmes.visualization import make_trajectory_step, trajectory_to_positions

__all__ = [
    "ACTION_DELTAS",
    "OPPOSITE_ACTION",
    "Maze",
    "generate_maze",
    "MazeEnv",
    "RewardConfig",
    "compute_step_reward",
    "find_safe_path_bfs",
    "select_epsilon_greedy",
    "select_greedy",
    "RandomAgent",
    "QLearningAgent",
    "SARSAAgent",
    "train_agent_sync",
    "compute_convergence_episode",
    "evaluate_policy",
    "summarize_evaluation_metrics",
    "run_hyperparameter_experiment",
    "run_reward_experiment",
    "run_generalization_tests",
    "make_trajectory_step",
    "trajectory_to_positions",
]
