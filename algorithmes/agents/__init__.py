"""
Sous-package `algorithmes.agents` :
Regroupe les politiques de sélection d'action (`policies.py`) et les 3 agents
du projet : `RandomAgent`, `QLearningAgent` (off-policy) et `SARSAAgent` (on-policy).
"""

from algorithmes.agents.policies import select_epsilon_greedy, select_greedy
from algorithmes.agents.q_learning import QLearningAgent
from algorithmes.agents.random_agent import RandomAgent
from algorithmes.agents.sarsa import SARSAAgent

__all__ = [
    "select_epsilon_greedy",
    "select_greedy",
    "RandomAgent",
    "QLearningAgent",
    "SARSAAgent",
]
