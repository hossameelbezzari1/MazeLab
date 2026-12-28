"""
===============================================================================
Environnement Gymnasium — `algorithmes/environment/maze_env.py`
===============================================================================
Implémente l'interface standard `gymnasium.Env` pour le labyrinthe MazeLab :
- Espace d'observations : `Discrete(H * W)` (indice entier de la cellule courante)
- Espace d'actions      : `Discrete(4)` (0=Haut, 1=Droite, 2=Bas, 3=Gauche)
- `reset()`             : Replace l'agent au point de départ `(0, 0)`
- `step(action)`        : Applique la transition, calcule la récompense via
                          `compute_step_reward` et gère `terminated` / `truncated`
- `render()`            : Rendu texte ASCII utile pour le débogage et les notebooks
===============================================================================
"""
from __future__ import annotations

from typing import Any, Dict, Optional, Tuple

import gymnasium as gym
from gymnasium import spaces

from algorithmes.environment.maze import ACTION_DELTAS, Maze
from algorithmes.environment.rewards import RewardConfig, compute_step_reward


class MazeEnv(gym.Env):
    """Environnement Gymnasium personnalisé représentant le MDP MazeLab."""

    metadata = {"render_modes": ["ansi"]}

    def __init__(
        self,
        maze: Maze,
        rewards: Optional[RewardConfig] = None,
        max_steps: int = 300,
        render_mode: Optional[str] = None,
    ) -> None:
        """
        Initialise l'environnement RL autour d'un objet `Maze`.

        Paramètres
        ----------
        maze : Maze
            Labyrinthe à explorer.
        rewards : Optional[RewardConfig]
            Barème des récompenses (pas, mur, piège, sortie).
        max_steps : int
            Limite maximale de pas par épisode avant troncature (`truncated=True`).
        render_mode : Optional[str]
            Mode d'affichage Gymnasium (`"ansi"` ou `None`).
        """
        super().__init__()
        self.maze = maze
        self.rewards = rewards or RewardConfig()
        self.max_steps = int(max_steps)
        self.render_mode = render_mode

        # Espaces discrets conformes à l'API Gymnasium
        self.observation_space = spaces.Discrete(maze.num_states)
        self.action_space = spaces.Discrete(4)

        self._pos: Tuple[int, int] = maze.start
        self._steps: int = 0
        self._trap_set = maze.trap_set

    @property
    def current_position(self) -> Tuple[int, int]:
        """Position actuelle (row, col) de l'agent."""
        return self._pos

    @property
    def current_state(self) -> int:
        """Indice d'état discret `s = row * width + col`."""
        return self.maze.pos_to_state(self._pos[0], self._pos[1])

    def reset(
        self,
        *,
        seed: Optional[int] = None,
        options: Optional[Dict[str, Any]] = None,
    ) -> Tuple[int, Dict[str, Any]]:
        """Réinitialise l'épisode au point de départ et renvoie `(observation, info)`."""
        super().reset(seed=seed)
        self._pos = self.maze.start
        self._steps = 0
        obs = self.current_state
        info = {
            "row": self._pos[0],
            "col": self._pos[1],
            "steps": self._steps,
            "event": "reset",
            "success": False,
            "hit_trap": False,
            "hit_wall": False,
        }
        return obs, info

    def step(self, action: int) -> Tuple[int, float, bool, bool, Dict[str, Any]]:
        """
        Exécute une action dans le labyrinthe et renvoie le quintuplet Gymnasium :
        `(next_obs, reward, terminated, truncated, info)`.
        """
        action_int = int(action)
        if action_int not in ACTION_DELTAS:
            raise ValueError(f"Invalid action: {action_int}. Expected 0, 1, 2, or 3.")

        self._steps += 1
        r, c = self._pos

        # Vérifier si le mouvement est bloqué par un mur
        hit_wall = not self.maze.can_move(r, c, action_int)
        if not hit_wall:
            dr, dc = ACTION_DELTAS[action_int]
            self._pos = (r + dr, c + dc)

        # Calculer la récompense et l'état terminal (sortie ou piège)
        reward, terminated, success, hit_trap, event = compute_step_reward(
            hit_wall=hit_wall,
            is_goal=(not hit_wall and self._pos == self.maze.goal),
            hit_trap=(not hit_wall and self._pos in self._trap_set),
            rewards=self.rewards,
        )

        # Troncature si la limite maximale de pas est atteinte sans terminer
        truncated = (not terminated) and (self._steps >= self.max_steps)
        if truncated:
            event = "truncated"

        obs = self.current_state
        info = {
            "row": self._pos[0],
            "col": self._pos[1],
            "steps": self._steps,
            "event": event,
            "success": success,
            "hit_trap": hit_trap,
            "hit_wall": hit_wall,
        }
        return obs, reward, terminated, truncated, info

    def render(self) -> Optional[str]:
        """Retourne une représentation ASCII du labyrinthe (A=Agent, S=Start, G=Goal, X=Piège)."""
        h, w = self.maze.height, self.maze.width
        lines = []
        for r in range(h):
            top_line = "+"
            mid_line = ""
            for c in range(w):
                top_line += "---+" if self.maze.walls[r][c][0] else "   +"
                left_wall = "|" if self.maze.walls[r][c][3] else " "
                if (r, c) == self._pos:
                    symbol = " A "
                elif (r, c) == self.maze.start:
                    symbol = " S "
                elif (r, c) == self.maze.goal:
                    symbol = " G "
                elif (r, c) in self._trap_set:
                    symbol = " X "
                else:
                    symbol = "   "
                mid_line += left_wall + symbol
            mid_line += "|" if self.maze.walls[r][w - 1][1] else " "
            lines.append(top_line)
            lines.append(mid_line)

        bottom_line = "+"
        for c in range(w):
            bottom_line += "---+" if self.maze.walls[h - 1][c][2] else "   +"
        lines.append(bottom_line)
        return "\n".join(lines)

    def close(self) -> None:
        """Libère les ressources éventuelles de l'environnement (aucune ici)."""
        return None
