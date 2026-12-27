# Protocole Expérimental — MazeLab (ML26-C20)

## Paramètres de référence

- $\alpha = 0.10$, $\gamma = 0.90$, $\varepsilon = 0.15$
- Budget : 2 000 épisodes, limite de 300 pas par épisode.

## Campagnes contrôlées (un paramètre à la fois)

1. $\alpha \in \{0.1, 0.3, 0.5\}$
2. $\gamma \in \{0.5, 0.9, 0.99\}$
3. $\varepsilon \in \{0.1, 0.3, 0.5\}$
4. Pénalité piège $\in \{-20, -50, -100\}$
5. Récompense de pas $\in \{-1, -2, -5\}$

## Généralisation (Défi bonus)

- **Test A (In-domain)** : évaluation sur le labyrinthe d'entraînement.
- **Test B (Zero-shot)** : évaluation sans mise à jour sur un nouveau labyrinthe de même taille.
- **Test C (From scratch)** : réinitialisation et entraînement complet sur le nouveau labyrinthe.
- **Test D (Warm start)** : initialisation avec la Q-Table source puis entraînement sur le nouveau labyrinthe.
