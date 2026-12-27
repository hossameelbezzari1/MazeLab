from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config.settings import settings
from routes.api import router as api_router
from routes.websocket import ws_router

app = FastAPI(
    title="MazeLab — RL Edition (ML26-C20)",
    description="API FastAPI + WebSocket pour l'apprentissage par renforcement dans un labyrinthe 3D.",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)
app.include_router(ws_router)
