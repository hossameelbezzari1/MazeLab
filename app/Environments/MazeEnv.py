from __future__ import annotations

from typing import Any, Dict, Optional, Tuple

import gymnasium as gym
from gymnasium import spaces

from app.Models.Maze import ACTION_DELTAS, Maze
from config.settings import RewardConfig


class MazeEnv(gym.Env):
    """
    Custom Gymnasium environment for MazeLab.

    Observation space: Discrete(H * W), state = row * W + col.
    Action space: Discrete(4) -> 0: Up, 1: Right, 2: Down, 3: Left.
    """

    metadata = {"render_modes": ["ansi"]}

    def __init__(
        self,
        maze: Maze,
        rewards: Optional[RewardConfig] = None,
        max_steps: int = 300,
        render_mode: Optional[str] = None,
    ) -> None:
        super().__init__()
        self.maze = maze
        self.rewards = rewards or RewardConfig()
        self.max_steps = int(max_steps)
        self.render_mode = render_mode

        self.observation_space = spaces.Discrete(maze.num_states)
        self.action_space = spaces.Discrete(4)

        self._pos: Tuple[int, int] = maze.start
        self._steps: int = 0
        self._trap_set = maze.trap_set

    @property
    def current_position(self) -> Tuple[int, int]:
        return self._pos

    @property
    def current_state(self) -> int:
        return self.maze.pos_to_state(self._pos[0], self._pos[1])

    def reset(
        self,
        *,
        seed: Optional[int] = None,
        options: Optional[Dict[str, Any]] = None,
    ) -> Tuple[int, Dict[str, Any]]:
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
        action_int = int(action)
        if action_int not in ACTION_DELTAS:
            raise ValueError(f"Invalid action: {action_int}. Expected 0, 1, 2, or 3.")

        self._steps += 1
        r, c = self._pos
        hit_wall = False
        hit_trap = False
        success = False
        terminated = False

        if not self.maze.can_move(r, c, action_int):
            # Wall collision: stay in place, apply wall penalty
            hit_wall = True
            reward = float(self.rewards.wall)
            event = "wall"
        else:
            dr, dc = ACTION_DELTAS[action_int]
            nr, nc = r + dr, c + dc
            self._pos = (nr, nc)

            # Exclusive reward rules: goal=+100, trap=-100, normal move=-1
            if self._pos == self.maze.goal:
                reward = float(self.rewards.goal)
                terminated = True
                success = True
                event = "goal"
            elif self._pos in self._trap_set:
                reward = float(self.rewards.trap)
                terminated = True
                hit_trap = True
                event = "trap"
            else:
                reward = float(self.rewards.step)
                event = "move"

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
        """Return a pedagogical ASCII rendering of the current maze state."""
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
        output = "\n".join(lines)
        if self.render_mode == "ansi":
            return output
        return output

    def close(self) -> None:
        return None
