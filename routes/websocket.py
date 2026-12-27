from __future__ import annotations

import asyncio

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from routes.api import simulation_service

ws_router = APIRouter(tags=["MazeLab WebSocket"])


@ws_router.websocket("/ws/runs/{run_id}")
async def run_websocket(websocket: WebSocket, run_id: str) -> None:
    await websocket.accept()
    loop = asyncio.get_running_loop()
    queue = simulation_service.subscribe(run_id, loop)

    snapshot = simulation_service.get_run_snapshot(run_id)
    if snapshot is None:
        await websocket.send_json({"type": "error", "message": f"Run '{run_id}' not found."})
        await websocket.close(code=1008)
        return

    # Send current state immediately if already finished
    if snapshot["status"] in ("completed", "stopped", "error"):
        event_type = snapshot["status"]
        await websocket.send_json(
            {
                "type": event_type,
                "run_id": run_id,
                "summary": snapshot.get("summary", {}),
                "evaluation": snapshot.get("evaluation", {}),
                "message": snapshot.get("error"),
            }
        )
        if queue is not None:
            simulation_service.unsubscribe(run_id, queue)
        await websocket.close()
        return

    assert queue is not None
    try:
        while True:
            try:
                event = await asyncio.wait_for(queue.get(), timeout=1.0)
                await websocket.send_json(event)
                if event.get("type") in ("completed", "stopped", "error"):
                    break
            except asyncio.TimeoutError:
                cur = simulation_service.get_run_snapshot(run_id)
                if cur and cur["status"] in ("completed", "stopped", "error"):
                    await websocket.send_json(
                        {
                            "type": cur["status"],
                            "run_id": run_id,
                            "summary": cur.get("summary", {}),
                            "evaluation": cur.get("evaluation", {}),
                        }
                    )
                    break
    except WebSocketDisconnect:
        pass
    finally:
        simulation_service.unsubscribe(run_id, queue)
