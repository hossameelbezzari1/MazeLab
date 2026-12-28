from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field


class RewardsPayload(BaseModel):
    step: float = Field(default=-1.0, le=0.0)
    wall: float = Field(default=-5.0, le=0.0)
    trap: float = Field(default=-100.0, le=0.0)
    goal: float = Field(default=100.0, gt=0.0)


class TrainRequest(BaseModel):
    maze_id: str = Field(..., min_length=1)
    algorithm: Literal["q_learning", "sarsa"] = "q_learning"
    alpha: float = Field(default=0.10, gt=0.0, le=1.0)
    gamma: float = Field(default=0.99, ge=0.0, le=1.0)
    epsilon: float = Field(default=0.15, ge=0.0, le=1.0)
    episodes: int = Field(default=2000, ge=1, le=50_000)
    max_steps: int = Field(default=300, ge=10, le=5_000)
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
    rewards: RewardsPayload = Field(default_factory=RewardsPayload)
    epsilon_decay: bool = False
    epsilon_min: float = Field(default=0.05, ge=0.0, le=1.0)
    stream_steps: bool = False
    step_delay_ms: int = Field(default=0, ge=0, le=500)
    warm_start: bool = False


class EvaluateRequest(BaseModel):
    maze_id: str = Field(..., min_length=1)
    algorithm: Literal["random", "q_learning", "sarsa"] = "q_learning"
    episodes: int = Field(default=50, ge=1, le=1_000)
    max_steps: int = Field(default=300, ge=10, le=5_000)
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
    rewards: RewardsPayload = Field(default_factory=RewardsPayload)


class ResetRequest(BaseModel):
    maze_id: Optional[str] = None
    algorithm: Optional[Literal["q_learning", "sarsa"]] = None
