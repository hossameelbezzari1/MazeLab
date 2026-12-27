import React from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import type { MazeData, Position } from '@/Types/maze';
import type { CameraView } from '@/Types/simulation';
import { Maze3D } from './Maze3D';
import { CameraController } from './CameraController';

interface MazeSceneProps {
  maze: MazeData | null;
  agentPos: Position;
  visitedPath: Position[];
  cameraView: CameraView;
  resetCameraSignal: number;
  showPathTrail: boolean;
  showBfsPath: boolean;
}

export const MazeScene: React.FC<MazeSceneProps> = ({
  maze,
  agentPos,
  visitedPath,
  cameraView,
  resetCameraSignal,
  showPathTrail,
  showBfsPath,
}) => {
  if (!maze) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sky-200/80 text-sm">
        Chargement du labyrinthe 3D...
      </div>
    );
  }

  const maxDim = Math.max(maze.width, maze.height);

  return (
    <div className="h-full w-full">
      <Canvas
        shadows
        gl={{ alpha: true, antialias: true }}
        camera={{ fov: 36, near: 0.1, far: 160, position: [11, 12.5, 11] }}
      >
        <ambientLight intensity={0.85} color="#dbeafe" />
        <directionalLight
          position={[10, 20, 12]}
          intensity={1.35}
          color="#ffffff"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <directionalLight position={[-10, 12, -8]} intensity={0.5} color="#7dd3fc" />
        <pointLight position={[0, 8, 0]} intensity={0.35} color="#bae6fd" />

        <Maze3D
          maze={maze}
          agentPos={agentPos}
          visitedPath={visitedPath}
          showPathTrail={showPathTrail}
          showBfsPath={showBfsPath}
        />

        <ContactShadows
          position={[0, -0.44, 0]}
          opacity={0.55}
          color="#020617"
          scale={maxDim * 2.2}
          blur={2.2}
          far={10}
        />

        <CameraController
          view={cameraView}
          resetSignal={resetCameraSignal}
          mazeSize={maxDim}
        />
      </Canvas>
    </div>
  );
};
