"""
Sous-package `algorithmes.training` :
Contient la boucle d'entraînement synchrone (`train_agent_sync`) utilisée par
les expériences, les tests unitaires et les notebooks Colab/Jupyter.
"""

from algorithmes.training.trainer import train_agent_sync

__all__ = ["train_agent_sync"]
