from app.Environments.MazeEnv import MazeEnv
from app.Models.Maze import Maze
from config.settings import RewardConfig


def _simple_3x3_maze() -> Maze:
    # Open 3x3 corridor except outer boundary walls
    walls = []
    for r in range(3):
        row = []
        for c in range(3):
            row.append([r == 0, c == 2, r == 2, c == 0])
        walls.append(row)
    m = Maze(
        maze_id="test-3x3",
        height=3,
        width=3,
        seed=1,
        difficulty="custom",
        start=(0, 0),
        goal=(0, 2),
        walls=walls,
        traps=[(1, 0)],
    )
    m.bfs_path = m.find_safe_path_bfs(avoid_traps=True) or []
    return m


def test_wall_collision_keeps_position_and_applies_penalty():
    maze = _simple_3x3_maze()
    env = MazeEnv(maze=maze, rewards=RewardConfig(), max_steps=50)
    obs, _ = env.reset(seed=1)
    assert obs == 0
    next_obs, reward, terminated, truncated, info = env.step(0)  # Up into boundary wall
    assert next_obs == 0
    assert reward == -5.0
    assert terminated is False
    assert truncated is False
    assert info["hit_wall"] is True


def test_trap_terminates_with_negative_reward():
    maze = _simple_3x3_maze()
    env = MazeEnv(maze=maze, rewards=RewardConfig(), max_steps=50)
    env.reset(seed=1)
    _, reward, terminated, truncated, info = env.step(2)  # Down to trap (1, 0)
    assert reward == -100.0
    assert terminated is True
    assert truncated is False
    assert info["hit_trap"] is True
    assert info["success"] is False


def test_goal_terminates_with_exclusive_positive_reward():
    maze = _simple_3x3_maze()
    env = MazeEnv(maze=maze, rewards=RewardConfig(), max_steps=50)
    env.reset(seed=1)
    _, r1, t1, tr1, _ = env.step(1)  # (0,1)
    assert r1 == -1.0
    assert t1 is False and tr1 is False
    _, r2, t2, tr2, info = env.step(1)  # (0,2) = goal
    assert r2 == 100.0  # exclusive (+100, NOT +99)
    assert t2 is True
    assert tr2 is False
    assert info["success"] is True


def test_step_limit_truncates_without_false_success():
    maze = _simple_3x3_maze()
    env = MazeEnv(maze=maze, rewards=RewardConfig(), max_steps=3)
    env.reset(seed=1)
    for _ in range(2):
        _, _, term, trunc, _ = env.step(0)
        assert not term and not trunc
    _, _, term, trunc, info = env.step(0)
    assert term is False
    assert trunc is True
    assert info["success"] is False
    assert info["event"] == "truncated"
