import React from 'react';
import type { Position } from '@/Types/maze';

interface PathTrailProps {
  path: Position[];
  width: number;
  height: number;
  color?: string;
  elevation?: number;
  radius?: number;
}

export const PathTrail: React.FC<PathTrailProps> = ({
  path,
  width,
  height,
  color = '#22d3ee',
  elevation = 0.09,
  radius = 0.095,
}) => {
  if (!path.length) return null;
  const offsetX = -width / 2 + 0.5;
  const offsetZ = -height / 2 + 0.5;

  const uniquePoints = path.filter(
    (p, i) => i === 0 || p.row !== path[i - 1].row || p.col !== path[i - 1].col
  );

  // Interpolate intermediate dots between consecutive cells for a crisp glowing dotted trail
  const dots: Array<[number, number]> = [];
  for (let i = 0; i < uniquePoints.length; i++) {
    const p = uniquePoints[i];
    const x1 = offsetX + p.col;
    const z1 = offsetZ + p.row;
    dots.push([x1, z1]);
    if (i < uniquePoints.length - 1) {
      const n = uniquePoints[i + 1];
      const x2 = offsetX + n.col;
      const z2 = offsetZ + n.row;
      dots.push([x1 + (x2 - x1) * 0.33, z1 + (z2 - z1) * 0.33]);
      dots.push([x1 + (x2 - x1) * 0.67, z1 + (z2 - z1) * 0.67]);
    }
  }

  return (
    <group>
      {dots.map(([x, z], idx) => (
        <mesh key={`dot-${idx}`} position={[x, elevation, z]}>
          <sphereGeometry args={[radius, 10, 10]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={1.6}
            roughness={0.15}
          />
        </mesh>
      ))}
    </group>
  );
};
