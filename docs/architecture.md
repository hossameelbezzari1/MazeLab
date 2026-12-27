# Architecture — MazeLab (ML26-C20)

MazeLab suit une architecture MVC inspirée de Laravel dans un dépôt unique :

- **Backend Python (`app/`, `config/`, `routes/`, `main.py`)** :
  - `app/Models/Maze.py` : génération procédurale Randomized DFS, validation BFS, placement des pièges hors chemin sûr.
  - `app/Environments/MazeEnv.py` : environnement `gymnasium.Env` (`Discrete(H*W)` × `Discrete(4)`).
  - `app/Algorithms/` : `RandomAgent`, `QLearningAgent`, `SARSAAgent`, `EpsilonGreedy`.
  - `app/Services/` : `MazeService`, `SimulationService` (threads + WebSocket), `EvaluationService`, `ExperimentService`, `GeneralizationService`, `StorageService`.
  - `app/Http/` : contrôleurs FastAPI et requêtes validées par Pydantic.
- **Frontend React + TypeScript (`resources/js/`)** :
  - Rendu 3D WebGL avec Three.js, React Three Fiber et React Three Drei.
  - 3 pages principales : `Simulation.tsx`, `Comparison.tsx`, `Experiments.tsx`.
  - Configuration intégrée : `MazeGeneratorDialog.tsx` et `SettingsDrawer.tsx`.
- **Persistance locale (`storage/`)** : JSON (labyrinthes, runs, expériences), NPY (Q-Tables), CSV/JSON (exports).
