from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List


BASE_DIR = Path(__file__).resolve().parent.parent


@dataclass(frozen=True)
class RewardConfig:
    step: float = -1.0
    wall: float = -5.0
    trap: float = -100.0
    goal: float = 100.0

    def to_dict(self) -> Dict[str, float]:
        return {
            "step": float(self.step),
            "wall": float(self.wall),
            "trap": float(self.trap),
            "goal": float(self.goal),
        }

    @classmethod
    def from_dict(cls, data: Dict[str, float] | None) -> "RewardConfig":
        if not data:
            return cls()
        return cls(
            step=float(data.get("step", -1.0)),
            wall=float(data.get("wall", -5.0)),
            trap=float(data.get("trap", -100.0)),
            goal=float(data.get("goal", 100.0)),
        )


DIFFICULTY_PRESETS: Dict[str, Dict[str, int]] = {
    "easy": {"height": 8, "width": 8, "num_traps": 3},
    "medium": {"height": 10, "width": 10, "num_traps": 5},
    "hard": {"height": 12, "width": 12, "num_traps": 8},
}


@dataclass(frozen=True)
class Settings:
    app_env: str = field(default_factory=lambda: os.getenv("APP_ENV", "development"))
    api_host: str = field(default_factory=lambda: os.getenv("API_HOST", "127.0.0.1"))
    api_port: int = field(default_factory=lambda: int(os.getenv("API_PORT", "8000")))
    cors_origins: List[str] = field(
        default_factory=lambda: [
            origin.strip()
            for origin in os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173",
            ).split(",")
            if origin.strip()
        ]
    )
    storage_dir: Path = field(
        default_factory=lambda: BASE_DIR / os.getenv("STORAGE_DIR", "storage")
    )

    default_alpha: float = 0.10
    default_gamma: float = 0.99
    default_epsilon: float = 0.15
    default_episodes: int = 2000
    default_max_steps: int = 300
    default_seed: int = 42


settings = Settings()
