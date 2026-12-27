# Modèle Mathématique — MazeLab (ML26-C20)

## Processus de Décision Markovien (MDP)

- **États** : $S = \{0, 1, \dots, H \cdot W - 1\}$, encodant la cellule $(r, c)$ par $s = r \cdot W + c$.
- **Actions** : $A = \{0\text{ (Haut)}, 1\text{ (Droite)}, 2\text{ (Bas)}, 3\text{ (Gauche)}\}$.
- **Récompenses (exclusives)** :
  - Déplacement normal : $-1$
  - Collision mur : $-5$ (position inchangée)
  - Piège : $-100$ (état terminal)
  - Sortie : $+100$ (état terminal)

## Q-Learning (off-policy)

$$Q(s, a) \leftarrow Q(s, a) + \alpha \left[ r + \gamma \max_{a'} Q(s', a') - Q(s, a) \right]$$

## SARSA (on-policy)

$$Q(s, a) \leftarrow Q(s, a) + \alpha \left[ r + \gamma Q(s', a') - Q(s, a) \right]$$

Pour tout état terminal (sortie ou piège), le terme de bootstrap vaut $0$. Pour une troncature due à la limite de pas (`max_steps`), le bootstrap est conservé.
