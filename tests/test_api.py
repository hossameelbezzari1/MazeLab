import time

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_maze_train_evaluate_and_export_flow():
    # 1. Create a maze
    maze_res = client.post(
        "/api/maze/new",
        json={"difficulty": "easy", "seed": 42},
    )
    assert maze_res.status_code == 200
    maze = maze_res.json()
    maze_id = maze["maze_id"]
    assert maze["solvable"] is True

    # 2. Fetch maze
    get_res = client.get(f"/api/maze/{maze_id}")
    assert get_res.status_code == 200
    assert get_res.json()["maze_id"] == maze_id

    # 3. Start async training
    train_res = client.post(
        "/api/train",
        json={
            "maze_id": maze_id,
            "algorithm": "q_learning",
            "alpha": 0.2,
            "gamma": 0.95,
            "epsilon": 0.15,
            "episodes": 150,
            "max_steps": 150,
            "seed": 42,
        },
    )
    assert train_res.status_code == 200
    run_id = train_res.json()["run_id"]

    # Wait briefly for background training thread to finish
    status = "running"
    for _ in range(50):
        run_res = client.get(f"/api/runs/{run_id}")
        assert run_res.status_code == 200
        status = run_res.json()["status"]
        if status == "completed":
            break
        time.sleep(0.1)
    assert status == "completed"

    # 4. Evaluate policy
    eval_res = client.post(
        "/api/evaluate",
        json={"maze_id": maze_id, "algorithm": "q_learning", "episodes": 10, "max_steps": 150, "seed": 42},
    )
    assert eval_res.status_code == 200
    assert "success_rate" in eval_res.json()

    # 5. Export CSV & JSON
    csv_res = client.get(f"/api/results/{run_id}/export?format=csv")
    assert csv_res.status_code == 200
    assert "episode,steps,reward" in csv_res.text

    json_res = client.get(f"/api/results/{run_id}/export?format=json")
    assert json_res.status_code == 200
    assert json_res.json()["run_id"] == run_id

    # 6. Compare endpoint
    cmp_res = client.get(f"/api/compare/{maze_id}?episodes=5")
    assert cmp_res.status_code == 200
    assert set(cmp_res.json()["agents"].keys()) == {"random", "q_learning", "sarsa"}

    # 7. Reset Q-tables
    reset_res = client.post("/api/reset", json={"maze_id": maze_id, "algorithm": "q_learning"})
    assert reset_res.status_code == 200
    assert reset_res.json()["deleted_qtables"] >= 1
