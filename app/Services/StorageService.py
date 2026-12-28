from __future__ import annotations

import csv
import io
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

from algorithmes.environment import Maze
from config.settings import settings


class StorageService:
    """Local JSON / CSV / NumPy persistence under storage/."""

    def __init__(self, base_dir: Optional[Path] = None) -> None:
        self.base_dir = Path(base_dir) if base_dir is not None else settings.storage_dir
        self.mazes_dir = self.base_dir / "mazes"
        self.qtables_dir = self.base_dir / "qtables"
        self.runs_dir = self.base_dir / "runs"
        self.experiments_dir = self.base_dir / "experiments"
        self.exports_dir = self.base_dir / "exports"

        for d in (
            self.mazes_dir,
            self.qtables_dir,
            self.runs_dir,
            self.experiments_dir,
            self.exports_dir,
        ):
            d.mkdir(parents=True, exist_ok=True)

    # --- Mazes ---
    def save_maze(self, maze: Maze) -> Path:
        path = self.mazes_dir / f"{maze.maze_id}.json"
        path.write_text(json.dumps(maze.to_dict(), indent=2), encoding="utf-8")
        return path

    def load_maze(self, maze_id: str) -> Optional[Maze]:
        path = self.mazes_dir / f"{maze_id}.json"
        if not path.exists():
            return None
        data = json.loads(path.read_text(encoding="utf-8"))
        return Maze.from_dict(data)

    def list_mazes(self) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        for path in sorted(self.mazes_dir.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True):
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
                results.append(
                    {
                        "maze_id": data["maze_id"],
                        "height": data["height"],
                        "width": data["width"],
                        "seed": data["seed"],
                        "difficulty": data.get("difficulty", "custom"),
                        "num_traps": len(data.get("traps", [])),
                        "bfs_length": data.get("bfs_length", 0),
                    }
                )
            except Exception:
                continue
        return results

    # --- Q-Tables ---
    def _qtable_key(self, maze_id: str, algorithm: str) -> str:
        return f"{maze_id}__{algorithm}"

    def save_qtable(
        self,
        maze_id: str,
        algorithm: str,
        q_table: np.ndarray,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Path:
        key = self._qtable_key(maze_id, algorithm)
        npy_path = self.qtables_dir / f"{key}.npy"
        meta_path = self.qtables_dir / f"{key}.json"
        np.save(npy_path, q_table)
        meta = {
            "maze_id": maze_id,
            "algorithm": algorithm,
            "shape": list(q_table.shape),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            **(metadata or {}),
        }
        meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")
        return npy_path

    def load_qtable(
        self, maze_id: str, algorithm: str
    ) -> Tuple[Optional[np.ndarray], Optional[Dict[str, Any]]]:
        key = self._qtable_key(maze_id, algorithm)
        npy_path = self.qtables_dir / f"{key}.npy"
        meta_path = self.qtables_dir / f"{key}.json"
        if not npy_path.exists():
            return None, None
        q_table = np.load(npy_path)
        meta = (
            json.loads(meta_path.read_text(encoding="utf-8"))
            if meta_path.exists()
            else {"maze_id": maze_id, "algorithm": algorithm}
        )
        return q_table, meta

    def reset_qtables(
        self,
        maze_id: Optional[str] = None,
        algorithm: Optional[str] = None,
    ) -> int:
        deleted = 0
        for path in list(self.qtables_dir.glob("*.npy")):
            stem = path.stem
            parts = stem.split("__")
            file_maze = parts[0] if len(parts) == 2 else ""
            file_algo = parts[1] if len(parts) == 2 else ""
            if maze_id and file_maze != maze_id:
                continue
            if algorithm and file_algo != algorithm:
                continue
            path.unlink(missing_ok=True)
            (self.qtables_dir / f"{stem}.json").unlink(missing_ok=True)
            deleted += 1
        return deleted

    # --- Runs ---
    def save_run(self, run_id: str, payload: Dict[str, Any]) -> Path:
        path = self.runs_dir / f"{run_id}.json"
        path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        return path

    def load_run(self, run_id: str) -> Optional[Dict[str, Any]]:
        path = self.runs_dir / f"{run_id}.json"
        if not path.exists():
            return None
        return json.loads(path.read_text(encoding="utf-8"))

    def list_runs(self) -> List[Dict[str, Any]]:
        runs: List[Dict[str, Any]] = []
        for path in sorted(self.runs_dir.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True):
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
                runs.append(
                    {
                        "run_id": data.get("run_id", path.stem),
                        "status": data.get("status", "unknown"),
                        "config": data.get("config", {}),
                        "summary": data.get("summary", {}),
                        "created_at": data.get("created_at"),
                        "duration_sec": data.get("duration_sec"),
                    }
                )
            except Exception:
                continue
        return runs

    # --- Experiments ---
    def save_experiment(self, experiment_id: str, payload: Dict[str, Any]) -> Path:
        path = self.experiments_dir / f"{experiment_id}.json"
        path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        return path

    def load_experiment(self, experiment_id: str) -> Optional[Dict[str, Any]]:
        path = self.experiments_dir / f"{experiment_id}.json"
        if not path.exists():
            return None
        return json.loads(path.read_text(encoding="utf-8"))

    def list_experiments(self) -> List[Dict[str, Any]]:
        exps: List[Dict[str, Any]] = []
        for path in sorted(self.experiments_dir.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True):
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
                exps.append(data)
            except Exception:
                continue
        return exps

    # --- Export helpers ---
    def export_run_csv(self, run_data: Dict[str, Any]) -> str:
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(
            [
                "episode",
                "steps",
                "reward",
                "success",
                "terminated",
                "truncated",
                "hit_trap",
                "epsilon",
            ]
        )
        for ep in run_data.get("episodes", []):
            writer.writerow(
                [
                    ep.get("episode"),
                    ep.get("steps"),
                    ep.get("reward"),
                    ep.get("success"),
                    ep.get("terminated"),
                    ep.get("truncated"),
                    ep.get("hit_trap", False),
                    ep.get("epsilon", ""),
                ]
            )
        return output.getvalue()

    def export_experiment_csv(self, exp_data: Dict[str, Any]) -> str:
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(
            [
                "parameter",
                "value",
                "algorithm",
                "success_rate_mean",
                "success_rate_std",
                "avg_steps_success_mean",
                "avg_reward_mean",
                "avg_reward_std",
                "convergence_episode_mean",
                "duration_sec_mean",
            ]
        )
        for row in exp_data.get("results", []):
            writer.writerow(
                [
                    row.get("parameter"),
                    row.get("value"),
                    row.get("algorithm"),
                    row.get("success_rate_mean"),
                    row.get("success_rate_std"),
                    row.get("avg_steps_success_mean"),
                    row.get("avg_reward_mean"),
                    row.get("avg_reward_std"),
                    row.get("convergence_episode_mean"),
                    row.get("duration_sec_mean"),
                ]
            )
        return output.getvalue()
