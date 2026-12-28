"""
===============================================================================
Politiques de choix d'action — `algorithmes/agents/policies.py`
===============================================================================
Implémente le compromis **Exploration vs Exploitation** en RL tabulaire :
- `select_epsilon_greedy` : Avec probabilité ε, explore une action aléatoire ;
                            avec probabilité (1 - ε), exploite la meilleure action.
- `select_greedy`         : Choisit l'action maximisant Q(s, a) (utilisée en
                            évaluation / mode « Après », avec ε = 0).

Les égalités entre valeurs Q maximales sont départagées aléatoirement de façon
uniforme afin d'éviter un biais systématique vers l'action 0 (Haut).
===============================================================================
"""
from __future__ import annotations

import numpy as np


def select_epsilon_greedy(
    q_row: np.ndarray,
    epsilon: float,
    rng: np.random.Generator,
) -> int:
    """
    Sélectionne une action selon la politique ε-greedy.

    Paramètres
    ----------
    q_row : np.ndarray
        Vecteur des valeurs Q(s, ·) pour l'état courant `s` (taille 4).
    epsilon : float
        Probabilité d'exploration comprise dans [0, 1].
    rng : np.random.Generator
        Générateur aléatoire NumPy pour la reproductibilité.

    Retourne
    --------
    int
        Indice de l'action choisie (0, 1, 2 ou 3).
    """
    num_actions = len(q_row)
    # Exploration : choisir une action au hasard avec probabilité epsilon
    if rng.random() < epsilon:
        return int(rng.integers(0, num_actions))
    # Exploitation : choisir l'action de valeur Q maximale
    return select_greedy(q_row, rng)


def select_greedy(q_row: np.ndarray, rng: np.random.Generator) -> int:
    """
    Sélectionne l'action gloutonne argmax_a Q(s, a) avec départage aléatoire uniforme.

    Paramètres
    ----------
    q_row : np.ndarray
        Vecteur des valeurs Q(s, ·) pour l'état courant `s`.
    rng : np.random.Generator
        Générateur aléatoire utilisé uniquement en cas d'égalité numérique.

    Retourne
    --------
    int
        Indice de l'action optimale estimée.
    """
    max_val = np.max(q_row)
    # Identifier toutes les actions atteignant la valeur maximale (à 1e-12 près)
    best_actions = np.flatnonzero(np.isclose(q_row, max_val, rtol=0.0, atol=1e-12))
    if len(best_actions) == 1:
        return int(best_actions[0])
    # Départage aléatoire uniforme en cas d'égalité (ex. Q-table initialisée à 0)
    return int(rng.choice(best_actions))
