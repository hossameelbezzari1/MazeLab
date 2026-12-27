import React, { useMemo } from 'react';

interface MazeWallProps {
  walls: boolean[][][];
  width: number;
  height: number;
}

interface WallSegment {
  key: string;
  position: [number, number, number];
  args: [number, number, number];
}

export const MazeWall: React.FC<MazeWallProps> = ({ walls, width, height }) => {
  const segments = useMemo<WallSegment[]>(() => {
    const segs: WallSegment[] = [];
    const wallHeight = 0.68;
    const thickness = 0.18;
    const offsetX = -width / 2 + 0.5;
    const offsetZ = -height / 2 + 0.5;

    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        const cellWalls = walls[r]?.[c];
        if (!cellWalls) continue;
        const cx = offsetX + c;
        const cz = offsetZ + r;

        if (cellWalls[0]) {
          segs.push({
            key: `t-${r}-${c}`,
            position: [cx, wallHeight / 2, cz - 0.5],
            args: [1 + thickness, wallHeight, thickness],
          });
        }
        if (cellWalls[3]) {
          segs.push({
            key: `l-${r}-${c}`,
            position: [cx - 0.5, wallHeight / 2, cz],
            args: [thickness, wallHeight, 1 + thickness],
          });
        }
        if (r === height - 1 && cellWalls[2]) {
          segs.push({
            key: `b-${r}-${c}`,
            position: [cx, wallHeight / 2, cz + 0.5],
            args: [1 + thickness, wallHeight, thickness],
          });
        }
        if (c === width - 1 && cellWalls[1]) {
          segs.push({
            key: `r-${r}-${c}`,
            position: [cx + 0.5, wallHeight / 2, cz],
            args: [thickness, wallHeight, 1 + thickness],
          });
        }
      }
    }
    return segs;
  }, [walls, width, height]);

  return (
    <group>
      {segments.map((seg) => (
        <mesh key={seg.key} position={seg.position} castShadow receiveShadow>
          <boxGeometry args={seg.args} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.08} />
        </mesh>
      ))}
    </group>
  );
};
