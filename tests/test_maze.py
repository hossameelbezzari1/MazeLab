from algorithmes.environment import Maze, generate_maze


def test_maze_generation_deterministic_by_seed():
    m1 = generate_maze(difficulty="easy", seed=123)
    m2 = generate_maze(difficulty="easy", seed=123)
    assert m1.to_dict() == m2.to_dict()


def test_maze_solvable_and_traps_not_on_safe_path():
    for diff in ("easy", "medium", "hard"):
        maze = generate_maze(difficulty=diff, seed=42)
        assert maze.solvable is True
        assert maze.start != maze.goal
        assert maze.start not in maze.trap_set
        assert maze.goal not in maze.trap_set
        bfs = maze.find_safe_path_bfs(avoid_traps=True)
        assert bfs is not None
        assert bfs[0] == maze.start
        assert bfs[-1] == maze.goal
        assert maze.bfs_length == len(bfs) - 1
        assert set(bfs).isdisjoint(maze.trap_set)


def test_maze_serialization_roundtrip():
    m1 = generate_maze(height=8, width=8, num_traps=3, difficulty="easy", seed=7)
    m2 = Maze.from_dict(m1.to_dict())
    assert m1.to_dict() == m2.to_dict()
