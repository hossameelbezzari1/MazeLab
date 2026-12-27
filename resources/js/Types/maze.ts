export type Difficulty = 'easy' | 'medium' | 'hard' | 'custom';

export interface Position {
  row: number;
  col: number;
}

export interface MazeData {
  mazeId: string;
  height: number;
  width: number;
  seed: number;
  difficulty: Difficulty;
  start: Position;
  goal: Position;
  /** walls[row][col] = [top, right, bottom, left] */
  walls: boolean[][][];
  traps: Position[];
  bfsPath: Position[];
  bfsLength: number;
  solvable: boolean;
}

export interface MazeSummary {
  mazeId: string;
  height: number;
  width: number;
  seed: number;
  difficulty: Difficulty;
  numTraps: number;
  bfsLength: number;
}

export interface MazeCreateParams {
  difficulty: Difficulty;
  height?: number;
  width?: number;
  numTraps?: number;
  seed: number;
}
