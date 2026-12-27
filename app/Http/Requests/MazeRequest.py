from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field


class MazeRequest(BaseModel):
    difficulty: Literal["easy", "medium", "hard", "custom"] = "medium"
    height: Optional[int] = Field(default=None, ge=3, le=30)
    width: Optional[int] = Field(default=None, ge=3, le=30)
    num_traps: Optional[int] = Field(default=None, ge=0, le=100)
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
