from __future__ import annotations

from typing import List, Literal

from pydantic import BaseModel, Field

from app.Http.Requests.TrainRequest import RewardsPayload


class ExperimentRequest(BaseModel):
    maze_id: str = Field(..., min_length=1)
    parameter: Literal["alpha", "gamma", "epsilon", "trap_penalty", "step_reward"] = "alpha"
    values: List[float] = Field(default_factory=lambda: [0.1, 0.3, 0.5], min_length=1, max_length=10)
    algorithms: List[Literal["random", "q_learning", "sarsa"]] = Field(
        default_factory=lambda: ["q_learning", "sarsa"], min_length=1
    )
    seeds: List[int] = Field(default_factory=lambda: [42, 43, 44], min_length=1, max_length=10)
    episodes: int = Field(default=800, ge=10, le=10_000)
    max_steps: int = Field(default=300, ge=10, le=5_000)
    base_alpha: float = Field(default=0.10, gt=0.0, le=1.0)
    base_gamma: float = Field(default=0.90, ge=0.0, le=1.0)
    base_epsilon: float = Field(default=0.15, ge=0.0, le=1.0)
    rewards: RewardsPayload = Field(default_factory=RewardsPayload)


class GeneralizationRequest(BaseModel):
    maze_id: str = Field(..., min_length=1)
    algorithm: Literal["q_learning", "sarsa"] = "q_learning"
    new_maze_seed: int = Field(default=999, ge=0, le=2_147_483_647)
    alpha: float = Field(default=0.10, gt=0.0, le=1.0)
    gamma: float = Field(default=0.90, ge=0.0, le=1.0)
    epsilon: float = Field(default=0.15, ge=0.0, le=1.0)
    episodes: int = Field(default=800, ge=10, le=10_000)
    max_steps: int = Field(default=300, ge=10, le=5_000)
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
    rewards: RewardsPayload = Field(default_factory=RewardsPayload)
