"""
Sous-package `algorithmes.experiments` :
Regroupe les protocoles expérimentaux reproductibles multi-seeds :
- `hyperparameters.py`    : Balayage d'un hyperparamètre (α, γ, ε, piège, pas)
- `reward_experiments.py` : Expériences dédiées au reward shaping
- `generalization.py`     : Tests de généralisation (A, B, C, D) sur nouveau labyrinthe
"""

from algorithmes.experiments.generalization import run_generalization_tests
from algorithmes.experiments.hyperparameters import run_hyperparameter_experiment
from algorithmes.experiments.reward_experiments import run_reward_experiment

__all__ = [
    "run_hyperparameter_experiment",
    "run_reward_experiment",
    "run_generalization_tests",
]
