import React from 'react';
import type { MazeData, Position } from '@/Types/maze';
import { MazeGrid } from './MazeGrid';
import { MazeWall } from './MazeWall';
import { Robot3D } from './Robot3D';
import { Trap3D } from './Trap3D';
import { ExitPortal } from './ExitPortal';
import { PathTrail } from './PathTrail';

interface Maze3DProps {
  maze: MazeData;
  agentPos: Position;
  visitedPath: Position[];
  showPathTrail: boolean;
  showBfsPath: boolean;
}

export const Maze3D: React.FC<Maze3DProps> = ({
  maze,
  agentPos,
  visitedPath,
  showPathTrail,
  showBfsPath,
}) => {
  const startX = -maze.width / 2 + 0.5 + maze.start.col;
  const startZ = -maze.height / 2 + 0.5 + maze.start.row;

  return (
    <group>
      <MazeGrid width={maze.width} height={maze.height} />
      <MazeWall walls={maze.walls} width={maze.width} height={maze.height} />

      {/* Start tile marker */}
      <mesh position={[startX, 0.035, startZ]} receiveShadow>
        <boxGeometry args={[0.72, 0.04, 0.72]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.25} />
      </mesh>

      <Trap3D traps={maze.traps} width={maze.width} height={maze.height} />
      <ExitPortal goal={maze.goal} width={maze.width} height={maze.height} />

      {showBfsPath && (
        <PathTrail
          path={maze.bfsPath}
          width={maze.width}
          height={maze.height}
          color="#10b981"
          elevation={0.07}
          radius={0.08}
        />
      )}

      {showPathTrail && (
        <PathTrail
          path={visitedPath}
          width={maze.width}
          height={maze.height}
          color="#06b6d4"
          elevation={0.1}
          radius={0.1}
        />
      )}

      <Robot3D position={agentPos} width={maze.width} height={maze.height} />
    </group>
  );
};
