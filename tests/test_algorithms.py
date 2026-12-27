import numpy as np

from app.Algorithms.EpsilonGreedy import select_epsilon_greedy, select_greedy
from app.Algorithms.QLearning import QLearningAgent
from app.Algorithms.RandomAgent import RandomAgent
from app.Algorithms.SARSA import SARSAAgent


def test_q_learning_update_formula():
    agent = QLearningAgent(num_states=4, num_actions=4, alpha=0.5, gamma=0.9, epsilon=0.1, seed=1)
    agent.q_table[1] = np.array([1.0, 4.0, 2.0, 0.0])
    # Non-terminal transition: Q(0, 1) <- 0 + 0.5 * (-1 + 0.9 * 4.0 - 0) = 0.5 * 2.6 = 1.3
    agent.update(state=0, action=1, reward=-1.0, next_state=1, terminated=False)
    assert np.isclose(agent.q_table[0, 1], 1.3)

    # Terminal transition: bootstrap = 0 -> Q(2, 0) <- 0 + 0.5 * (100.0 - 0) = 50.0
    agent.update(state=2, action=0, reward=100.0, next_state=3, terminated=True)
    assert np.isclose(agent.q_table[2, 0], 50.0)


def test_sarsa_update_uses_actual_next_action():
    agent = SARSAAgent(num_states=4, num_actions=4, alpha=0.5, gamma=0.9, epsilon=0.1, seed=1)
    agent.q_table[1] = np.array([1.0, 10.0, 2.0, 0.0])
    # Choose next_action=2 (Q=2.0), NOT max (10.0)
    # Q(0, 1) <- 0 + 0.5 * (-1 + 0.9 * 2.0 - 0) = 0.5 * 0.8 = 0.4
    agent.update(state=0, action=1, reward=-1.0, next_state=1, next_action=2, terminated=False)
    assert np.isclose(agent.q_table[0, 1], 0.4)


def test_epsilon_greedy_extremes():
    rng = np.random.default_rng(42)
    q_row = np.array([0.0, 5.0, 1.0, -2.0])
    # epsilon=0 always picks greedy action 1
    for _ in range(20):
        assert select_epsilon_greedy(q_row, epsilon=0.0, rng=rng) == 1
        assert select_greedy(q_row, rng=rng) == 1

    # epsilon=1 explores multiple actions
    picks = {select_epsilon_greedy(q_row, epsilon=1.0, rng=rng) for _ in range(100)}
    assert len(picks) == 4


def test_random_agent_baseline():
    agent = RandomAgent(num_actions=4, seed=42)
    picks = {agent.select_action(state=0) for _ in range(100)}
    assert picks == {0, 1, 2, 3}
