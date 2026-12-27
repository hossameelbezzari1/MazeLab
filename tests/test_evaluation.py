import numpy as np

from app.Models.Maze import generate_maze
from app.Services.EvaluationService import EvaluationService
from app.Services.SimulationService import train_agent_sync


def test_evaluation_does_not_modify_q_table():
    maze = generate_maze(difficulty="easy", seed=42)
    q_table, _ = train_agent_sync(
        maze=maze,
        algorithm="q_learning",
        alpha=0.2,
        gamma=0.95,
        epsilon=0.2,
        episodes=400,
        max_steps=200,
        seed=42,
    )
    q_before = q_table.copy()
    evaluator = EvaluationService()
    res = evaluator.evaluate_policy(
        maze=maze,
        algorithm="q_learning",
        q_table=q_table,
        episodes=10,
        max_steps=200,
        seed=99,
    )
    assert np.array_equal(q_table, q_before)
    assert res["success_rate"] == 100.0
    assert res["avg_steps_success"] is not None
    assert res["avg_steps_success"] >= maze.bfs_length


def test_sarsa_learns_easy_maze():
    maze = generate_maze(difficulty="easy", seed=42)
    _, result = train_agent_sync(
        maze=maze,
        algorithm="sarsa",
        alpha=0.2,
        gamma=0.95,
        epsilon=0.15,
        episodes=500,
        max_steps=200,
        seed=42,
    )
    assert result["evaluation"]["success_rate"] >= 80.0
