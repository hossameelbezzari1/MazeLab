import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/Services/api';
import { useSimulationStore } from '@/Store/simulationStore';
import { useWebSocket } from '@/Hooks/useWebSocket';
import type { Position } from '@/Types/maze';
import type { SimulationEvent } from '@/Types/simulation';
import type { EvaluationResult, TrajectoryStep } from '@/Types/training';

export interface ConvergencePoint {
  episode: number;
  rollingReward: number;
  rollingSuccessRate: number;
}

export function useSimulation() {
  const {
    maze,
    algorithm,
    mode,
    setMode,
    hyperparams,
    rewards,
    playbackSpeed,
  } = useSimulationStore();

  const [agentPos, setAgentPos] = useState<Position>({ row: 0, col: 0 });
  const [visitedPath, setVisitedPath] = useState<Position[]>([]);
  const [steps, setSteps] = useState(0);
  const [score, setScore] = useState(0);
  const [episode, setEpisode] = useState(0);
  const [currentEpsilon, setCurrentEpsilon] = useState(hyperparams.epsilon);
  const [statusLabel, setStatusLabel] = useState('Prêt');
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [isTraining, setIsTraining] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [convergence, setConvergence] = useState<ConvergencePoint[]>([]);
  const [lastEvaluation, setLastEvaluation] = useState<EvaluationResult | null>(null);
  const [trajectory, setTrajectory] = useState<TrajectoryStep[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const replayTimerRef = useRef<number | null>(null);
  const replayIndexRef = useRef(0);
  const replayPausedRef = useRef(false);

  const stopReplayTimer = useCallback(() => {
    if (replayTimerRef.current !== null) {
      window.clearInterval(replayTimerRef.current);
      replayTimerRef.current = null;
    }
  }, []);

  // Reset robot to start whenever maze changes
  useEffect(() => {
    stopReplayTimer();
    setIsReplaying(false);
    setActiveRunId(null);
    setIsTraining(false);
    setIsPaused(false);
    setConvergence([]);
    setLastEvaluation(null);
    setTrajectory([]);
    if (maze) {
      setAgentPos(maze.start);
      setVisitedPath([maze.start]);
    }
    setSteps(0);
    setScore(0);
    setEpisode(0);
    setStatusLabel('Prêt');
  }, [maze, stopReplayTimer]);

  const startTrajectoryReplay = useCallback(
    (traj: TrajectoryStep[], label: string) => {
      stopReplayTimer();
      if (!traj.length) return;

      setTrajectory(traj);
      replayIndexRef.current = 0;
      replayPausedRef.current = false;
      setIsReplaying(true);
      setIsPaused(false);
      setStatusLabel(label);

      const first = traj[0];
      setAgentPos({ row: first.row, col: first.col });
      setVisitedPath([{ row: first.row, col: first.col }]);
      setSteps(0);
      setScore(0);

      let runningScore = 0;
      const intervalMs = Math.max(45, Math.round(240 / playbackSpeed));

      replayTimerRef.current = window.setInterval(() => {
        if (replayPausedRef.current) return;
        replayIndexRef.current += 1;
        const idx = replayIndexRef.current;
        if (idx >= traj.length) {
          stopReplayTimer();
          setIsReplaying(false);
          const last = traj[traj.length - 1];
          if (last.event === 'goal') setStatusLabel('Sortie atteinte');
          else if (last.event === 'trap') setStatusLabel('Piège déclenché');
          else if (last.event === 'truncated') setStatusLabel('Limite de pas atteinte');
          else setStatusLabel('Terminé');
          return;
        }
        const stepItem = traj[idx];
        runningScore += stepItem.reward;
        setAgentPos({ row: stepItem.row, col: stepItem.col });
        setVisitedPath((prev) => [...prev, { row: stepItem.row, col: stepItem.col }]);
        setSteps(stepItem.steps);
        setScore(Math.round(runningScore * 100) / 100);
      }, intervalMs);
    },
    [playbackSpeed, stopReplayTimer]
  );

  const handleWsEvent = useCallback(
    (event: SimulationEvent) => {
      switch (event.type) {
        case 'started':
          setStatusLabel('Entraînement en cours');
          setIsTraining(true);
          setIsPaused(false);
          break;
        case 'step':
          setAgentPos(event.position);
          setVisitedPath((prev) => {
            if (event.steps === 1) return [event.position];
            return [...prev.slice(-80), event.position];
          });
          setSteps(event.steps);
          break;
        case 'progress':
          setEpisode(event.episode);
          setCurrentEpsilon(event.epsilon);
          setScore(event.rollingReward);
          setConvergence((prev) => [
            ...prev,
            {
              episode: event.episode,
              rollingReward: event.rollingReward,
              rollingSuccessRate: event.rollingSuccessRate,
            },
          ]);
          break;
        case 'paused':
          setIsPaused(true);
          setStatusLabel('En pause');
          break;
        case 'resumed':
          setIsPaused(false);
          setStatusLabel('Entraînement en cours');
          break;
        case 'completed':
          setIsTraining(false);
          setIsPaused(false);
          setStatusLabel('Entraînement terminé');
          if (activeRunId) {
            api
              .getRun(activeRunId)
              .then((snap) => {
                if (snap.evaluation && snap.evaluation.trajectory) {
                  setLastEvaluation(snap.evaluation as EvaluationResult);
                  setMode('after');
                  startTrajectoryReplay(
                    snap.evaluation.trajectory,
                    'Relecture après apprentissage'
                  );
                }
              })
              .catch(() => {});
          }
          break;
        case 'stopped':
          setIsTraining(false);
          setIsPaused(false);
          setStatusLabel('Entraînement arrêté');
          break;
        case 'error':
          setIsTraining(false);
          setIsPaused(false);
          setErrorMessage(event.message);
          setStatusLabel('Erreur');
          break;
      }
    },
    [activeRunId, setMode, startTrajectoryReplay]
  );

  useWebSocket(activeRunId, handleWsEvent);

  const runAction = useCallback(async () => {
    if (!maze) return;
    setErrorMessage(null);
    stopReplayTimer();

    if (mode === 'training') {
      if (algorithm === 'random') {
        // Random agent has no training: run baseline evaluation directly
        const evalRes = await api.evaluate({
          mazeId: maze.mazeId,
          algorithm: 'random',
          episodes: 20,
          maxSteps: hyperparams.maxSteps,
          seed: hyperparams.seed,
          rewards,
        });
        setLastEvaluation(evalRes);
        startTrajectoryReplay(evalRes.trajectory, 'Agent aléatoire (baseline)');
        return;
      }
      setConvergence([]);
      setEpisode(0);
      setIsTraining(true);
      setStatusLabel('Démarrage...');
      try {
        const res = await api.startTraining({
          mazeId: maze.mazeId,
          algorithm,
          alpha: hyperparams.alpha,
          gamma: hyperparams.gamma,
          epsilon: hyperparams.epsilon,
          episodes: hyperparams.episodes,
          maxSteps: hyperparams.maxSteps,
          seed: hyperparams.seed,
          rewards,
          epsilonDecay: hyperparams.epsilonDecay,
          epsilonMin: hyperparams.epsilonMin,
          streamSteps: true,
          stepDelayMs: 0,
        });
        setActiveRunId(res.runId);
      } catch (err) {
        setIsTraining(false);
        setErrorMessage(err instanceof Error ? err.message : 'Erreur lancement');
      }
      return;
    }

    // Mode 'before' (Random baseline) or 'after' (Greedy trained evaluation)
    const evalAlgo = mode === 'before' ? 'random' : algorithm;
    setStatusLabel('Évaluation...');
    try {
      const evalRes = await api.evaluate({
        mazeId: maze.mazeId,
        algorithm: evalAlgo,
        episodes: 20,
        maxSteps: hyperparams.maxSteps,
        seed: hyperparams.seed,
        rewards,
      });
      if (mode === 'after' && evalRes.trained === false) {
        const algoLabel = evalAlgo === 'sarsa' ? 'SARSA' : 'Q-Learning';
        setErrorMessage(
          `Aucun modèle ${algoLabel} entraîné pour ce labyrinthe. Passez en mode « Entraînement » d'abord.`
        );
        setStatusLabel('Non entraîné');
        return;
      }
      setLastEvaluation(evalRes);
      setCurrentEpsilon(mode === 'before' ? 1 : 0);
      startTrajectoryReplay(
        evalRes.trajectory,
        mode === 'before' ? 'Avant apprentissage (Aléatoire)' : `Après apprentissage (${algorithm})`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erreur évaluation');
    }
  }, [maze, mode, algorithm, hyperparams, rewards, stopReplayTimer, startTrajectoryReplay]);

  const pauseAction = useCallback(async () => {
    if (isTraining && activeRunId) {
      await api.pauseRun(activeRunId);
    } else if (isReplaying) {
      replayPausedRef.current = true;
      setIsPaused(true);
      setStatusLabel('En pause');
    }
  }, [isTraining, activeRunId, isReplaying]);

  const resumeAction = useCallback(async () => {
    if (isTraining && activeRunId) {
      await api.resumeRun(activeRunId);
    } else if (isReplaying) {
      replayPausedRef.current = false;
      setIsPaused(false);
      setStatusLabel('Relecture en cours');
    }
  }, [isTraining, activeRunId, isReplaying]);

  const stopAction = useCallback(async () => {
    if (isTraining && activeRunId) {
      await api.stopRun(activeRunId);
    }
    stopReplayTimer();
    setIsReplaying(false);
    setIsPaused(false);
    setStatusLabel('Arrêté');
  }, [isTraining, activeRunId, stopReplayTimer]);

  const resetTrajectory = useCallback(() => {
    stopReplayTimer();
    setIsReplaying(false);
    setIsPaused(false);
    if (maze) {
      setAgentPos(maze.start);
      setVisitedPath([maze.start]);
    }
    setSteps(0);
    setScore(0);
    setStatusLabel('Réinitialisé');
  }, [maze, stopReplayTimer]);

  const replayLast = useCallback(() => {
    if (trajectory.length > 0) {
      startTrajectoryReplay(trajectory, 'Relecture de la trajectoire');
    }
  }, [trajectory, startTrajectoryReplay]);

  return {
    agentPos,
    visitedPath,
    steps,
    score,
    episode,
    currentEpsilon,
    statusLabel,
    isTraining,
    isPaused,
    isReplaying,
    convergence,
    lastEvaluation,
    trajectory,
    errorMessage,
    activeRunId,
    runAction,
    pauseAction,
    resumeAction,
    stopAction,
    resetTrajectory,
    replayLast,
  };
}
