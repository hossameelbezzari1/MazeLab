# MazeLab — RL Edition (ML26-C20)

> Agent intelligent dans un labyrinthe par apprentissage par renforcement  
> Mini-projet de Machine Learning — ISGA, Campus Fès

| Information | Détail |
|---|---|
| Identifiant | ML26-C20 |
| Module | Machine Learning |
| Étudiant | Hossame El Bezzari |
| Enseignant | Pr. Hicham El Akhal |
| Année universitaire | 2026-2027 |
| Niveau | Intermédiaire |
| Version | V3 — Architecture TypeScript, interface simplifiée et documentation visuelle |

## Aperçu de l'application (captures d'écran)

> Les emplacements ci-dessous sont prévus pour les captures réelles de MazeLab. Une fois les images ajoutées au dépôt GitHub dans `docs/screenshots/`, elles apparaîtront automatiquement dans le README. Les visuels ne sont pas encore fournis : ne pas présenter ces emplacements comme des captures d'une application terminée.

### Simulation — avant et après apprentissage

| Avant apprentissage — Agent aléatoire | Après apprentissage — Agent entraîné |
| :---: | :---: |
| ![Simulation avant apprentissage](docs/screenshots/01-simulation-before.png) | ![Simulation après apprentissage](docs/screenshots/03-simulation-after.png) |

### Entraînement en cours

![Simulation et entraînement en cours avec télémétrie et courbe](docs/screenshots/02-simulation-training.png)

### Génération du labyrinthe et paramètres

| Nouveau labyrinthe (dialogue) | Paramètres (drawer) |
| :---: | :---: |
| ![Dialogue de génération du labyrinthe](docs/screenshots/04-maze-generator.png) | ![Drawer de configuration](docs/screenshots/05-settings-drawer.png) |

### Comparaison des agents

![Comparaison Random Agent, Q-Learning et SARSA](docs/screenshots/06-comparison.png)

### Expérimentations scientifiques

![Experiences, hyperparamètres, convergence et généralisation](docs/screenshots/07-experiments.png)

**Organisation des images dans GitHub :**

```text
docs/
└── screenshots/
    ├── 01-simulation-before.png
    ├── 02-simulation-training.png
    ├── 03-simulation-after.png
    ├── 04-maze-generator.png
    ├── 05-settings-drawer.png
    ├── 06-comparison.png
    └── 07-experiments.png
```

Placer ce document sous le nom `README.md` à la racine du dépôt et ajouter les PNG dans le répertoire indiqué. Respecter exactement les noms et la casse des fichiers. Les références sont relatives, donc compatibles avec l'affichage GitHub sans URL externe.

---

## Table des matières

1. [Présentation du projet](#1-présentation-du-projet)
2. [Objectifs et exigences](#2-objectifs-et-exigences)
3. [Modélisation du labyrinthe](#3-modélisation-du-labyrinthe)
4. [Apprentissage par renforcement](#4-apprentissage-par-renforcement)
5. [Hyperparamètres et expériences](#5-hyperparamètres-et-expériences)
6. [Évaluation scientifique](#6-évaluation-scientifique)
7. [Généralisation](#7-généralisation-défi-bonus)
8. [Application graphique 3D](#8-application-graphique-3d)
9. [Interfaces et fonctionnalités](#9-interfaces-et-fonctionnalités)
10. [Architecture MVC](#10-architecture-mvc)
11. [API et communication](#11-api-et-communication-en-temps-réel)
12. [Structure des fichiers](#12-structure-des-fichiers)
13. [Notebooks et données](#13-notebooks-et-données)
14. [Technologies](#14-technologies)
15. [Installation et exécution](#15-installation-et-exécution-prévues)
16. [Tests et validation](#16-tests-et-validation)
17. [Plan de réalisation](#17-plan-de-réalisation)
18. [Livrables et références](#18-livrables-et-références)

---

## 1. Présentation du projet

MazeLab est une application pédagogique de simulation 3D permettant d'observer comment un agent apprend, par essais et erreurs, à atteindre la sortie d'un labyrinthe contenant des murs et des pièges.

L'agent ne reçoit pas directement le bon chemin : il interagit avec un environnement, obtient des récompenses ou des pénalités, puis améliore progressivement sa stratégie.

Le projet compare trois approches :

- **Agent aléatoire** : référence (baseline), sans apprentissage.
- **Q-Learning** : apprentissage par renforcement off-policy.
- **SARSA** : apprentissage par renforcement on-policy.

L'objectif scientifique est d'évaluer l'influence des récompenses et des hyperparamètres sur la qualité des trajets, le taux de réussite et la vitesse d'apprentissage.

L'application adoptera une direction artistique **jeux 3D isométriques**, claire et minimaliste : labyrinthe aux murs blancs, sol bleu clair, robot autonome, pièges rouges, sortie verte et trajet lumineux. Le rendu sera original, inspiré des conventions générales des jeux de puzzle 3D, sans reproduire une interface propriétaire.

**Statut :** ce document décrit la conception cible et les fonctionnalités à implémenter. Il ne prétend pas que tous les modules sont déjà développés ou testés.

## 2. Objectifs et exigences

| Exigence du sujet officiel | Réponse prévue |
|---|---|
| Modéliser un labyrinthe et ses pénalités | Environnement Gymnasium personnalisé |
| Générer le labyrinthe par programme | Randomized Depth-First Search (DFS) |
| Faire varier α, γ et ε | Campagne d'expérimentation comparative |
| Étudier les récompenses | Plusieurs configurations de reward |
| Animer avant/après apprentissage | Simulateur Three.js avec deux modes de visualisation |
| Comparer les modèles | Agent aléatoire, Q-Learning, SARSA |
| Évaluer la longueur du chemin | Nombre de pas et longueur moyenne des réussites |
| Évaluer le succès | Pourcentage d'épisodes terminés à la sortie |
| Évaluer la convergence | Récompense moyenne et taux de réussite au fil des épisodes |
| Défi bonus : nouveau labyrinthe | Tests sans réentraînement et comparaison avec réentraînement |

### Périmètre

- Un agent unique sur une grille discrète.
- Un départ, une sortie, des murs et des pièges.
- Quatre actions de déplacement.
- Entraînement local sur CPU, sans modèle de Deep Learning.
- Interface web locale ; aucune authentification ou base de données obligatoire.

## 3. Modélisation du labyrinthe

### 3.1 Représentation

Le labyrinthe est une grille logique de `H × W` cellules. Chaque cellule possède des passages ouverts ou des murs bloquant les déplacements vers ses voisines. Le moteur 3D transforme les murs en géométrie visible.

| Élément | Signification |
|---|---|
| Cellule libre | Accessible à l'agent |
| Mur | Passage interdit vers une cellule voisine, ou limite extérieure |
| Départ | Position initiale de l'agent |
| Sortie | Objectif à atteindre |
| Piège | Cellule dangereuse terminant l'épisode |

### 3.2 Niveaux de difficulté proposés

| Difficulté | Grille logique | Pièges indicatifs |
|---|---:|---:|
| Facile | 8 × 8 | 3 |
| Moyenne | 10 × 10 | 5 |
| Difficile | 12 × 12 | 8 |

Ces valeurs sont des paramètres configurables, pas des exigences imposées par le sujet.

### 3.3 Génération procédurale

1. Initialiser les cellules et les murs.
2. Choisir une cellule initiale.
3. Parcourir les cellules avec **Randomized DFS** ; ouvrir un passage lors de chaque visite d'une cellule non visitée.
4. Définir le départ et la sortie sur des cellules distinctes.
5. Calculer un chemin sûr avec BFS (pour validation uniquement).
6. Placer les pièges en dehors de ce chemin sûr.
7. Vérifier à nouveau qu'au moins un chemin sans piège relie départ et sortie.
8. Conserver la seed et la configuration pour pouvoir reproduire le labyrinthe.

L'algorithme DFS travaille sur les cellules logiques : les tailles 8 × 8, 10 × 10 et 12 × 12 sont donc prises en charge sans ambiguïté liée à une grille de murs de taille impaire.

**Important :** la DFS garantit la connectivité avant les pièges. La solvabilité doit aussi être vérifiée après leur placement. Le chemin BFS n'est jamais transmis à l'agent comme stratégie ; il sert à contrôler l'environnement et à établir une référence optimale.

### 3.4 Environnement Gymnasium

Créer une classe `MazeEnv` dérivée de `gymnasium.Env`.

| Composant | Définition |
|---|---|
| Agent | Robot intelligent |
| Environnement | Labyrinthe courant |
| Observation / état | Position discrète (ligne, colonne), encodée par un entier |
| Espace d'observation | `Discrete(H * W)` |
| Actions | `Discrete(4)` |
| Politique | Stratégie ε-greedy pendant l'entraînement |
| Épisode | Tentative du départ jusqu'à la sortie, un piège ou la limite de pas |

Actions :

| Code | Action |
|---:|---|
| 0 | Haut |
| 1 | Droite |
| 2 | Bas |
| 3 | Gauche |

Interface Gymnasium :

- `reset(seed=None, options=None)` retourne l'observation initiale et les informations.
- `step(action)` retourne `observation, reward, terminated, truncated, info`.
- `terminated = True` si la sortie est atteinte ou si l'agent tombe dans un piège.
- `truncated = True` si la limite de déplacements est atteinte avant un état terminal.
- `render()` : rendu pédagogique optionnel, compatible avec les notebooks.
- `close()` : fermeture des ressources éventuelles.

La même représentation et les mêmes règles doivent être utilisées par les trois agents.

### 3.5 Récompenses et pénalités

Conserver les valeurs du cahier des charges initial comme configuration de référence :

| Action / événement | Récompense | Effet |
|---|---:|---|
| Action normale autorisée | -1 | Déplacement |
| Collision avec un mur | -5 | L'agent reste sur place |
| Piège | -100 | Fin de l'épisode |
| Sortie | +100 | Fin de l'épisode |

Les règles sont exclusives : une transition vers la sortie vaut +100, et non +100 - 1.

Limiter les épisodes à un nombre configurable de pas (par exemple 300). La limite évite les boucles infinies sans assimiler une troncature à un piège.

## 4. Apprentissage par renforcement

### 4.1 Agent aléatoire — baseline

L'agent choisit uniformément l'une des quatre actions, sans mémoire ni entraînement.

Cet agent permet de mesurer les performances de référence avant apprentissage.

### 4.2 Q-Table

Pour un labyrinthe de H × W cellules et quatre actions :

```text
Q.shape = (H * W, 4)
```

Chaque valeur Q(s, a) estime le retour attendu lorsque l'agent choisit l'action a à l'état s.

La table est initialisée à zéro. Les valeurs sont mises à jour après chaque transition.

### 4.3 Politique ε-greedy

- Avec une probabilité ε : choisir une action aléatoire (exploration).
- Avec une probabilité 1 - ε : choisir une action maximisant Q(s, a) (exploitation).
- En cas d'égalité, choisir aléatoirement parmi les actions maximales.

Pendant l'évaluation après apprentissage, utiliser une politique gloutonne (`epsilon = 0`), sans mise à jour de la Q-Table. La stratégie d'exploration en entraînement est distincte de la stratégie de test.

### 4.4 Q-Learning (off-policy)

Le modèle utilise la valeur de la meilleure action future pour mettre à jour Q :

```math
Q(s,a) \leftarrow Q(s,a) + \alpha[r + \gamma \max_{a'}Q(s',a') - Q(s,a)]
```

### 4.5 SARSA (on-policy)

Le modèle prend en compte l'action future effectivement choisie par sa politique :

```math
Q(s,a) \leftarrow Q(s,a) + \alpha[r + \gamma Q(s',a') - Q(s,a)]
```

SARSA tire l'action suivante selon ε-greedy et conserve cette action pour la transition suivante.

Pour les états terminaux, la valeur future est nulle dans les deux algorithmes. Pour une troncature due uniquement à la limite de pas, l'implémentation doit distinguer cette situation d'un véritable état terminal ; dans le cadre d'une limite de temps externe, conserver le bootstrap.

### 4.6 Flux d'apprentissage

```mermaid
flowchart TD
    A[Réinitialiser environnement] --> B[Observer état]
    B --> C[Choisir action selon epsilon-greedy]
    C --> D[Exécuter action]
    D --> E[Observer récompense et nouvel état]
    E --> F[Mettre à jour Q-Table]
    F --> G{Épisode terminé ou limite atteinte ?}
    G -->|Non| B
    G -->|Oui| H[Enregistrer métriques]
    H --> I{Dernier épisode ?}
    I -->|Non| A
    I -->|Oui| J[Évaluer politique sans apprentissage]
```

## 5. Hyperparamètres et expériences

### 5.1 Paramètres initiaux

| Paramètre | Valeur V1 conservée / valeur proposée | Rôle |
|---|---:|---|
| α (alpha) | 0,10 | Taux d'apprentissage |
| γ (gamma) | 0,90 | Facteur d'actualisation |
| ε (epsilon) | 0,15 | Probabilité d'exploration |
| Épisodes | 2 000 | Budget d'entraînement indicatif |
| Max steps | 300 | Limite par épisode |

Pour l'expérience de référence, ε reste constant. Un mode optionnel de décroissance de ε (par exemple de 1 à 0,05) peut être comparé séparément.

### 5.2 Expériences demandées

| Expérience | Valeurs proposées |
|---|---|
| Variation de α | 0,1 ; 0,3 ; 0,5 |
| Variation de γ | 0,5 ; 0,9 ; 0,99 |
| Variation de ε | 0,1 ; 0,3 ; 0,5 |
| Variation de la pénalité des pièges | -20 ; -50 ; -100 |
| Variation de la récompense de déplacement | -1 ; -2 ; -5 |

Faire varier **un seul paramètre à la fois** et conserver les autres paramètres constants pour interpréter l'effet observé. Chaque expérience doit être exécutée pour Q-Learning et SARSA avec le même budget d'entraînement.

### 5.3 Protocole reproductible

1. Générer un labyrinthe et enregistrer sa seed.
2. Fixer les récompenses, le nombre d'épisodes et la limite de pas.
3. Entraîner chaque modèle avec plusieurs seeds indépendantes (par exemple 5).
4. Évaluer les politiques finales sans exploration ni apprentissage, dans des conditions identiques.
5. Exécuter l'agent aléatoire sur le même labyrinthe et avec la même limite de pas.
6. Répéter sur plusieurs labyrinthes solvables.
7. Calculer les statistiques et sauvegarder les résultats bruts.

Les valeurs proposées constituent un protocole à valider expérimentalement. Aucune performance n'est présumée à l'avance.

## 6. Évaluation scientifique

### 6.1 Métriques

| Métrique | Calcul / interprétation |
|---|---|
| Taux de réussite | Épisodes atteignant la sortie / épisodes testés × 100 |
| Longueur moyenne des trajets réussis | Moyenne des pas sur les réussites uniquement |
| Pas moyens sur toutes les tentatives | Moyenne des pas, y compris pièges et limites |
| Récompense cumulée | Somme des récompenses d'un épisode |
| Taux de pièges | Épisodes terminés dans un piège / épisodes testés × 100 |
| Taux de troncature | Épisodes limités par le nombre de pas / épisodes testés × 100 |
| Référence BFS | Longueur du plus court chemin sûr |
| Écart à l'optimalité | Pas d'un trajet réussi - longueur BFS |
| Durée d'apprentissage | Temps mesuré pour le même budget d'épisodes |
| Convergence | Évolution de la récompense et du taux de réussite |

Conserver les valeurs individuelles et présenter moyenne et écart-type sur les seeds. Lorsqu'aucune tentative ne réussit, la longueur moyenne des trajets réussis doit être indiquée comme non applicable, et non comme zéro.

Pour comparer la vitesse d'apprentissage, utiliser la courbe de récompenses et un critère explicite de convergence (par exemple premier épisode où le taux de succès glissant dépasse 90 % sur une fenêtre de 100 épisodes). Si le seuil n'est jamais atteint, l'indiquer.

### 6.2 Tableau de comparaison à compléter après exécution

| Agent | Succès (%) | Pas moyens réussis | Reward moyen | Durée d'entraînement |
|---|---:|---:|---:|---:|
| Aléatoire | À mesurer | À mesurer | À mesurer | Sans entraînement |
| Q-Learning | À mesurer | À mesurer | À mesurer | À mesurer |
| SARSA | À mesurer | À mesurer | À mesurer | À mesurer |

### 6.3 Graphiques attendus

- Courbe de récompense par épisode et moyenne glissante (fenêtre documentée).
- Courbe de succès glissant.
- Comparaison du taux de réussite des trois agents.
- Comparaison des pas moyens sur les épisodes réussis.
- Impact des hyperparamètres et de la pénalité des pièges.
- Trajets avant / après apprentissage sur le même labyrinthe.

**Règle :** aucun graphique de résultats ne doit être inventé. Chaque figure doit être générée à partir d'une exécution réelle et identifier le protocole utilisé.

## 7. Généralisation (défi bonus)

Une Q-Table basée uniquement sur la position est liée à la topologie du labyrinthe d'entraînement : à coordonnées identiques, les actions peuvent être différentes dans un autre labyrinthe.

Le simple fait de changer de labyrinthe puis de réentraîner l'agent ne démontre pas une généralisation sans apprentissage.

### Tests proposés

| Test | Description |
|---|---|
| A — In-domain | Tester le modèle entraîné sur son labyrinthe d'origine |
| B — Zero-shot | Tester la Q-Table sans mise à jour sur un nouveau labyrinthe solvable de même taille |
| C — From scratch | Réinitialiser la Q-Table et entraîner sur le nouveau labyrinthe |
| D — Warm start (optionnel) | Réutiliser les valeurs Q comme initialisation sur un labyrinthe différent mais de même taille |

Comparer les scores sur plusieurs seeds de labyrinthes. Les tables positionnelles de tailles différentes ne sont pas directement compatibles ; pour un nouveau format, réinitialiser la Q-Table ou introduire une représentation d'état adaptée.

Une généralisation limitée est un résultat scientifique valide. Une politique réellement transférable demanderait une représentation plus riche (par exemple des observations locales et une méthode de généralisation appropriée), au-delà du périmètre obligatoire de ce mini-projet.

## 8. Application graphique 3D

### 8.1 Direction artistique

- Vue isométrique orthographique, labyrinthe entièrement visible.
- Sol bleu clair et murs blancs à géométrie extrudée.
- Robot autonome 3D blanc et cyan.
- Pièges rouges identifiables par icône et couleur.
- Portail de sortie vert et trajet visible au sol.
- Éclairage doux, ombres de contact et matériaux simples.
- Interface légère, professionnelle, esprit jeu de puzzle 3D.
- HUD compact : agent sélectionné, score, pas, épisode et statut.

### 8.2 Moteur graphique

- **Three.js** : scène, caméra, lumière, géométries et rendu WebGL.
- **React Three Fiber** : intégration déclarative de Three.js dans React avec des composants TSX.
- **React Three Drei** : outils de caméra, chargement de modèles et interactions.
- **Tailwind CSS** : interface, menus, panneau de réglages et tableaux.
- **Recharts** : graphiques pédagogiques.

Le robot peut d'abord être créé à partir de primitives 3D simples (sphère, boîte, cylindres). Un modèle original au format GLB/GLTF pourra le remplacer ensuite. Les sons doivent rester optionnels et provenir d'assets autorisés ou originaux.

### 8.3 Commandes de simulation

- Lancer, pause, reprendre, arrêter, réinitialiser le trajet.
- Vitesse d'animation x0,5 / x1 / x2 / x4.
- Rotation, zoom et réinitialisation de la caméra.
- Vue 3D isométrique ou vue de dessus.
- Affichage facultatif du chemin, des cellules visitées et des obstacles.
- Mode manuel optionnel, clairement distinct du mode Agent aléatoire.

**Note :** le rendu est une représentation de l'état calculé par Python, pas un deuxième moteur ML. Une action et une transition doivent correspondre exactement à la même cellule et à la même récompense côté serveur et côté interface.

Le sujet suggère Pygame. Le choix React + Three.js est proposé pour obtenir l'interface 3D ; il doit être validé avec l'enseignant si Pygame constitue une technologie imposée. Un rendu 2D Python optionnel peut compléter le notebook et servir de solution pédagogique indépendante.

## 9. Interfaces et fonctionnalités

L'application comporte **trois pages principales** : Simulation, Comparaison et Expérimentations. La génération du labyrinthe et les paramètres sont intégrés sous forme de dialogue et de drawer afin d'éviter des pages inutiles.

Toute l'interface React est développée en **TypeScript (TSX)**.

### 9.1 Structure générale

- En-tête compact avec le logo MazeLab et la navigation par onglets.
- Onglets : **Simulation**, **Comparaison**, **Expérimentations**.
- Bouton de paramètres dans l'en-tête.
- Pas de menu principal séparé : la Simulation constitue la page d'accueil.
- Mise en page responsive, dominante claire, sans panneaux décoratifs inutiles.

```mermaid
flowchart TD
    A[Application MazeLab] --> B[Simulation]
    A --> C[Comparaison]
    A --> D[Expérimentations]
    B --> E[Dialogue Nouveau labyrinthe]
    A --> F[Settings Drawer]
    B --> C
    C --> D
```

### 9.2 Simulation — `Simulation.tsx`

- Scène 3D isométrique interactive.
- Choix de l'agent : Random, Q-Learning, SARSA.
- Onglets ou modes **Avant apprentissage**, **Entraînement**, **Après apprentissage**.
- Lancer, pause, reprendre, arrêter, réinitialiser et régler la vitesse.
- Indicateurs en direct : épisode, pas, récompense, epsilon et statut.
- Courbe d'apprentissage compacte et option de rejouer une trajectoire enregistrée.
- Bouton **Nouveau labyrinthe** ouvrant un dialogue.

Captures prévues : `01-simulation-before.png`, `02-simulation-training.png`, `03-simulation-after.png`.

### 9.3 Comparaison — `Comparison.tsx`

- Sélection du même labyrinthe et du même protocole.
- Agent aléatoire vs Q-Learning vs SARSA.
- Tableau des métriques, graphiques comparatifs et trajets avant/après.
- Affichage du plus court chemin sûr BFS comme référence d'évaluation, jamais comme politique d'apprentissage.

Capture prévue : `06-comparison.png`.

### 9.4 Expérimentations — `Experiments.tsx`

- Historique et lancement des expériences.
- Variation contrôlée de α, γ, ε et des récompenses.
- Courbes de convergence et analyse statistique.
- Filtres par modèle, seed et configuration.
- Tests de généralisation.
- Export CSV/JSON des mesures réelles.

Capture prévue : `07-experiments.png`.

### 9.5 Dialogue Nouveau labyrinthe — `MazeGeneratorDialog.tsx`

Composant intégré à la Simulation, pas une page autonome.

- Taille et difficulté.
- Nombre de pièges, seed automatique ou manuelle.
- Aperçu 2D / 3D.
- Validation de la solvabilité et bouton Générer.

Capture prévue : `04-maze-generator.png`.

### 9.6 Paramètres — `SettingsDrawer.tsx`

Drawer accessible depuis l'en-tête, sans quitter la page actuelle.

- Alpha, gamma et epsilon.
- Nombre d'épisodes, maximum de déplacements et seed.
- Configuration des récompenses.
- Vitesse d'animation, affichage du trajet et audio ON/OFF.
- Réinitialisation des Q-Tables avec confirmation.

Capture prévue : `05-settings-drawer.png`.

### 9.7 Organisation des routes React

| Route | Page TypeScript | Rôle |
|---|---|---|
| / | Simulation.tsx | Accueil, entraînement, visualisation |
| /comparison | Comparison.tsx | Comparer les trois agents |
| /experiments | Experiments.tsx | Étudier les paramètres et les résultats |

La génération et les paramètres n'ont pas besoin de routes dédiées : leur état est contrôlé localement par des composants React.

### 9.8 TypeScript et contrats de données

- Activer le mode strict dans la configuration TypeScript.
- Utiliser `.tsx` pour les composants et pages React.
- Utiliser `.ts` pour les hooks, types, services, stores et utilitaires sans JSX.
- Centraliser les types métier dans `resources/js/Types/`.
- Typer les données REST et les événements WebSocket.
- Valider les entrées côté Python avec Pydantic ; les types TypeScript ne remplacent pas cette validation serveur.

Exemple de contrats partagés par les composants (types indicatifs à implémenter) :

```ts
export type Algorithm = 'random' | 'q_learning' | 'sarsa';
export type Action = 0 | 1 | 2 | 3;

export interface Position {
  row: number;
  col: number;
}

export interface TrainingConfig {
  mazeId: string;
  algorithm: Exclude<Algorithm, 'random'>;
  alpha: number;
  gamma: number;
  epsilon: number;
  episodes: number;
  maxSteps: number;
  seed: number;
}

export interface EpisodeMetrics {
  episode: number;
  steps: number;
  reward: number;
  success: boolean;
  terminated: boolean;
  truncated: boolean;
}

export type SimulationEvent =
  | { type: 'step'; position: Position; action: Action; reward: number; steps: number }
  | { type: 'episode_end'; metrics: EpisodeMetrics }
  | { type: 'completed'; runId: string }
  | { type: 'error'; message: string };
```

Conserver une conversion explicite dans le service API si le backend utilise des noms snake_case et le frontend des noms camelCase. Compléter l'union avec les événements documentés dans la section API lors de l'implémentation.

## 10. Architecture MVC

L'architecture est inspirée de Laravel, dans un seul dépôt. Le code Python porte la logique métier et le Machine Learning ; React + TypeScript porte la représentation graphique.

```mermaid
flowchart LR
    R[React TSX + Three.js] <-->|REST / WebSocket| C[FastAPI Controllers]
    C --> S[Simulation / Experiment Services]
    S --> E[MazeEnv / Gymnasium]
    S --> A[Random / Q-Learning / SARSA]
    E --> M[Maze Model]
    S --> T[Résultats locaux JSON / CSV / NumPy]
```

### Responsabilités

| Couche | Rôle |
|---|---|
| Models | Structure du labyrinthe et données |
| Environments | Règles de transition, récompenses et fin d'épisode |
| Algorithms | Politiques et mises à jour Q |
| Services | Exécution, expérimentation, évaluation, persistance |
| Controllers / Requests | API, validation et orchestration côté HTTP |
| Pages / Components | Interface utilisateur, affichage d'état et graphiques |

## 11. API et communication en temps réel

### 11.1 Endpoints REST proposés

| Méthode | Route | Rôle |
|---|---|---|
| GET | /api/health | Vérifier l'état du serveur |
| POST | /api/maze/new | Générer un labyrinthe solvable |
| GET | /api/maze/{maze_id} | Lire le labyrinthe |
| POST | /api/train | Créer une exécution d'entraînement |
| GET | /api/runs/{run_id} | Consulter l'état et les métriques |
| POST | /api/runs/{run_id}/pause | Mettre en pause l'entraînement |
| POST | /api/runs/{run_id}/resume | Reprendre l'entraînement |
| POST | /api/runs/{run_id}/stop | Arrêter une exécution |
| POST | /api/evaluate | Évaluer une stratégie sans entraînement |
| POST | /api/experiments | Lancer une campagne d'expériences |
| GET | /api/results | Consulter les résultats persistés |
| GET | /api/results/{run_id}/export | Télécharger le résultat |
| POST | /api/reset | Réinitialiser les tables sélectionnées |

Le démarrage d'un entraînement retourne un identifiant d'exécution. Le traitement s'effectue hors de la boucle principale du serveur afin de ne pas bloquer l'API.

### 11.2 WebSocket

Route proposée : `/ws/runs/{run_id}`.

Événements à communiquer :

| Événement | Données |
|---|---|
| started | Configuration et identifiant |
| step | Cellule, action, reward, pas, épisode |
| episode_end | Score cumulé, pas, réussite, cause de fin |
| progress | Épisodes effectués, epsilon, métriques récentes |
| paused / resumed | État de l'exécution |
| completed | Résultat global et référence vers les données |
| stopped / error | Arrêt ou erreur explicite |

L'entraînement peut s'exécuter rapidement sans animation pour les expériences massives. En mode visualisation, envoyer des états à une cadence maîtrisée ou rejouer les trajectoires enregistrées. La pause de la lecture graphique est distincte d'une pause effective de l'entraînement côté serveur.

### 11.3 Exemple de configuration (illustratif)

```json
{
  "maze_id": "maze-example-01",
  "algorithm": "q_learning",
  "alpha": 0.1,
  "gamma": 0.9,
  "epsilon": 0.15,
  "episodes": 2000,
  "max_steps": 300,
  "seed": 42,
  "rewards": {
    "step": -1,
    "wall": -5,
    "trap": -100,
    "goal": 100
  }
}
```

## 12. Structure des fichiers

```text
mazelab-rl/
├── app/
│   ├── __init__.py
│   ├── Http/
│   │   ├── __init__.py
│   │   ├── Controllers/
│   │   │   ├── __init__.py
│   │   │   ├── MazeController.py
│   │   │   ├── TrainingController.py
│   │   │   ├── EvaluationController.py
│   │   │   └── ExperimentController.py
│   │   └── Requests/
│   │       ├── __init__.py
│   │       ├── MazeRequest.py
│   │       ├── TrainRequest.py
│   │       └── ExperimentRequest.py
│   ├── Models/
│   │   ├── __init__.py
│   │   └── Maze.py
│   ├── Environments/
│   │   ├── __init__.py
│   │   └── MazeEnv.py
│   ├── Algorithms/
│   │   ├── __init__.py
│   │   ├── RandomAgent.py
│   │   ├── QLearning.py
│   │   ├── SARSA.py
│   │   └── EpsilonGreedy.py
│   └── Services/
│       ├── __init__.py
│       ├── MazeService.py
│       ├── SimulationService.py
│       ├── EvaluationService.py
│       ├── ExperimentService.py
│       ├── GeneralizationService.py
│       └── StorageService.py
├── config/
│   ├── __init__.py
│   └── settings.py
├── routes/
│   ├── __init__.py
│   ├── api.py
│   └── websocket.py
├── resources/
│   ├── css/
│   │   └── app.css
│   └── js/
│       ├── Components/
│       │   ├── Layout/
│       │   │   ├── AppLayout.tsx
│       │   │   └── GameHUD.tsx
│       │   ├── Maze/
│       │   │   ├── MazeScene.tsx
│       │   │   ├── Maze3D.tsx
│       │   │   ├── MazeGrid.tsx
│       │   │   ├── MazeWall.tsx
│       │   │   ├── Robot3D.tsx
│       │   │   ├── Trap3D.tsx
│       │   │   ├── ExitPortal.tsx
│       │   │   ├── PathTrail.tsx
│       │   │   └── CameraController.tsx
│       │   ├── Simulation/
│       │   │   ├── SimulationControls.tsx
│       │   │   ├── TelemetryPanel.tsx
│       │   │   └── AlgorithmSelector.tsx
│       │   ├── Charts/
│       │   │   ├── ConvergenceChart.tsx
│       │   │   └── ComparisonChart.tsx
│       │   └── UI/
│       │       ├── Button.tsx
│       │       ├── SettingsDrawer.tsx
│       │       └── MazeGeneratorDialog.tsx
│       ├── Pages/
│       │   ├── Simulation.tsx
│       │   ├── Comparison.tsx
│       │   └── Experiments.tsx
│       ├── Hooks/
│       │   ├── useSimulation.ts
│       │   └── useWebSocket.ts
│       ├── Services/
│       │   └── api.ts
│       ├── Store/
│       │   └── simulationStore.ts
│       ├── Types/
│       │   ├── maze.ts
│       │   ├── training.ts
│       │   ├── simulation.ts
│       │   ├── experiments.ts
│       │   └── api.ts
│       └── app.tsx
├── public/
│   └── assets/
│       ├── models/
│       ├── textures/
│       └── audio/
├── notebooks/
│   ├── 01_Maze_Environment.ipynb
│   ├── 02_Random_Agent.ipynb
│   ├── 03_Q_Learning.ipynb
│   ├── 04_SARSA.ipynb
│   ├── 05_Hyperparameters.ipynb
│   └── 06_Model_Comparison.ipynb
├── storage/
│   ├── mazes/
│   ├── qtables/
│   ├── runs/
│   ├── experiments/
│   └── exports/
├── tests/
│   ├── test_maze.py
│   ├── test_maze_env.py
│   ├── test_algorithms.py
│   ├── test_evaluation.py
│   └── test_api.py
├── docs/
│   ├── architecture.md
│   ├── mathematical-model.md
│   ├── experiments.md
│   └── screenshots/
│       ├── 01-simulation-before.png
│       ├── 02-simulation-training.png
│       ├── 03-simulation-after.png
│       ├── 04-maze-generator.png
│       ├── 05-settings-drawer.png
│       ├── 06-comparison.png
│       └── 07-experiments.png
├── index.html
├── main.py
├── requirements.txt
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── .env.example
├── .gitignore
└── README.md
```

Cette structure représente une cible. Le développement peut commencer avec moins de fichiers et extraire les composants au fur et à mesure. Les fichiers `__init__.py` rendent les packages Python explicites. Les composants React utilisent TSX ; les modules sans JSX utilisent TS. Les trois pages principales remplacent les six pages de la V2, et les configurations s’ouvrent dans un dialogue ou un drawer.

## 13. Notebooks et données

### 13.1 Google Colab

| Notebook | Contenu |
|---|---|
| 01 — Maze Environment | Générateur, états, actions, transitions, récompenses |
| 02 — Random Agent | Référence et premières mesures |
| 03 — Q-Learning | Q-Table, epsilon-greedy, entraînement et visualisations |
| 04 — SARSA | Mise à jour on-policy et évaluation |
| 05 — Hyperparameters | Tests reproductibles et influence des paramètres |
| 06 — Model Comparison | Comparaison finale, convergence et généralisation |

Les notebooks comprennent du texte explicatif, les cellules de code nécessaires et les résultats d'exécution ; ils réutilisent autant que possible le même environnement et les mêmes algorithmes que l'application.

### 13.2 Stockage

Aucun jeu de données externe n'est requis. Les labyrinthes et résultats sont générés par le programme.

| Répertoire | Format | Contenu |
|---|---|---|
| storage/mazes | JSON | Grilles, murs, pièges, seed |
| storage/qtables | NPY + JSON | Valeurs Q et métadonnées (taille, maze_id, modèle) |
| storage/runs | JSON / CSV | Trajectoires et métriques par épisode |
| storage/experiments | CSV / JSON | Paramètres, statistiques, résultats comparatifs |
| storage/exports | CSV / JSON / PNG | Exports pour rapport et présentation |

Les données générées restent locales. Une base SQLite est facultative si le volume ou l'historique l'exigent ; elle n'est pas nécessaire pour ce mini-projet.

## 14. Technologies

| Domaine | Technologies |
|---|---|
| Machine Learning | Python, NumPy, Gymnasium |
| Modèles | Q-Learning tabulaire, SARSA, Random Agent |
| API | FastAPI, Uvicorn, Pydantic, WebSocket |
| Frontend | React, TypeScript (TSX), Vite, Tailwind CSS |
| Rendu 3D | Three.js, @react-three/fiber, @react-three/drei |
| Graphiques | Matplotlib (notebooks), Recharts (web) |
| Stockage | JSON, CSV, NumPy |
| Expérimentations | Google Colab / Jupyter |
| Tests | pytest, tests UI optionnels |
| Gestion de versions | Git |

## 15. Installation et exécution prévues

Les commandes suivantes s'appliquent lorsque les fichiers de configuration et les points d'entrée auront été implémentés dans le dépôt.

### 15.1 Prérequis

- Python 3.10 ou supérieur, avec version compatible avec les dépendances retenues.
- Node.js et npm compatibles avec Vite.
- Git.
- Navigateur prenant en charge WebGL.

### 15.2 Backend — Windows PowerShell

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

### 15.3 Backend — Linux / macOS

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload
```

Dépendances Python à déclarer dans `requirements.txt` :

```text
fastapi
uvicorn[standard]
pydantic
numpy
gymnasium
matplotlib
pytest
httpx
```

### 15.4 Frontend — un second terminal, à la racine

```bash
npm install
npm run dev
```

Dépendances à déclarer dans `package.json` : React, React DOM, Three.js, React Three Fiber, React Three Drei, Recharts, Vite, plugin React pour Vite, Tailwind CSS et son intégration Vite. Ajouter TypeScript et les déclarations de types nécessaires (notamment `@types/react`, `@types/react-dom` et `@types/three`), ainsi que React Router si utilisé pour les trois routes.

### 15.5 Adresses locales indicatives

- API FastAPI : http://localhost:8000
- Documentation OpenAPI : http://localhost:8000/docs
- Application Vite : http://localhost:5173

Configurer le proxy Vite (HTTP et WebSocket) vers FastAPI ou des origines CORS autorisées. Ne pas exposer le serveur local au réseau public sans configuration de sécurité appropriée.

### 15.6 Environnement et validation

Créer `.env` à partir de `.env.example` dans le dépôt local, sans le committer. Les variables serveur et les variables accessibles au navigateur doivent être séparées.

```powershell
.\.venv\Scripts\python.exe -m pytest -q
npm run typecheck
npm run build
```

Prévoir le script `typecheck` dans `package.json`, exécutant la vérification TypeScript sans générer de fichiers JavaScript (par exemple sur les configurations de projet retenues).

## 16. Tests et validation

| Test | Résultat attendu |
|---|---|
| Génération par seed | Même configuration et même seed donnent le même labyrinthe |
| Solvabilité | Un chemin sans piège existe après génération |
| Départ / sortie | Distincts, accessibles, jamais piégés |
| Collision | Position inchangée, pénalité correcte |
| Piège | Récompense négative, terminaison |
| Sortie | +100, terminaison |
| Limite de pas | Troncature, sans faux succès |
| Q-Learning | Mise à jour calculée correctement sur une transition simple |
| SARSA | Mise à jour avec l'action effectivement choisie |
| Politique ε-greedy | Exploration et exploitation respectent la configuration |
| Évaluation | Aucune modification de la Q-Table pendant le test |
| Baseline | Choix aléatoire sans apprentissage |
| Stockage | Résultats complets, relisibles et liés à la configuration |
| API | Validations, erreurs compréhensibles, routes accessibles |
| 3D | Positions et collisions cohérentes avec l'environnement Python |
| Entraînement asynchrone | Interface réactive et arrêt/pause effectifs |
| Export | Données et paramètres conservés sans perte |

Ne pas valider le projet sur une seule réussite visuelle : les résultats doivent être reproductibles et comparables.

## 17. Plan de réalisation

| Phase | Travail | Critère de validation |
|---|---|---|
| 1 — Compréhension | Modèle mathématique et règles | Expliquer état, action, reward, épisode |
| 2 — Environnement | Générateur DFS et MazeEnv | Labyrinthes solvables, tests de transitions |
| 3 — Agent aléatoire | Baseline | Premières mesures reproductibles |
| 4 — Q-Learning | Entraînement tabulaire | Courbes et trajet après entraînement |
| 5 — SARSA | Alternative on-policy | Comparaison avec Q-Learning |
| 6 — Expériences | Hyperparamètres, rewards, seeds | Statistiques et graphiques mesurés |
| 7 — API | FastAPI et WebSocket | Exécution et transmission des états |
| 8 — UI 3D | React TSX + Three.js | Trois pages, animation avant/après, dialogue et drawer |
| 9 — Résultats | Comparaison, export, généralisation | Tests complets et rapport |
| 10 — Soutenance | Documentation, démonstration | Présentation claire du travail et des limites |

**Priorité :** réaliser d'abord le Machine Learning dans Colab / Python. Le frontend 3D ne doit pas masquer un environnement ou un protocole expérimental non validé.

## 18. Livrables et références

### Livrables finaux

- Code source du projet Git.
- Notebooks Google Colab exécutables, expliqués et documentés.
- Application MazeLab avec rendu 3D et animation avant/après.
- Résultats expérimentaux bruts et graphiques.
- Rapport académique : problématique, méthode, modèles, expériences, résultats, limites et conclusion.
- Présentation de soutenance et démonstration.
- Documentation d'installation et tests.
- Captures d'écran réelles, nommées et référencées dans le README GitHub.

### Références techniques à consulter

- Guide indiqué dans le sujet officiel : [Gymnasium — Create a custom environment](https://gymnasium.farama.org/introduction/create_custom_env/)
- [Documentation Gymnasium](https://gymnasium.farama.org/)
- [Documentation NumPy](https://numpy.org/doc/)
- [Documentation FastAPI](https://fastapi.tiangolo.com/)
- [Documentation Three.js](https://threejs.org/docs/)
- [Documentation React Three Fiber](https://r3f.docs.pmnd.rs/)

---

**MazeLab — RL Edition | ML26-C20**  
Hossame El Bezzari — ISGA, Campus Fès — 2026-2027