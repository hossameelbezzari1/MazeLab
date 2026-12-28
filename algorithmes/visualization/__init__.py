"""
Sous-package `algorithmes.visualization` :
Fournit les utilitaires de structuration et d'extraction des trajectoires
utilisées pour l'animation 3D côté React/Three.js et les notebooks.
"""

from algorithmes.visualization.trajectory import (
    make_trajectory_step,
    trajectory_to_positions,
)

__all__ = ["make_trajectory_step", "trajectory_to_positions"]
