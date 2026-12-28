"""
Sous-package `algorithmes.evaluation` :
Regroupe l'évaluation gloutonne sans modification de la Q-table (`evaluator.py`),
le calcul des métriques standardisées (`metrics.py`) et la détection de
convergence (`convergence.py`).
"""

from algorithmes.evaluation.convergence import compute_convergence_episode
from algorithmes.evaluation.evaluator import evaluate_policy
from algorithmes.evaluation.metrics import summarize_evaluation_metrics

__all__ = [
    "compute_convergence_episode",
    "evaluate_policy",
    "summarize_evaluation_metrics",
]
