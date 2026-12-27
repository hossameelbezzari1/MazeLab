import React from 'react';

interface MazeGridProps {
  width: number;
  height: number;
}

export const MazeGrid: React.FC<MazeGridProps> = ({ width, height }) => {
  return (
    <group>
      {/* Crisp white/silver plinth base */}
      <mesh position={[0, -0.24, 0]} receiveShadow castShadow>
        <boxGeometry args={[width + 0.52, 0.38, height + 0.52]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.12} />
      </mesh>
      {/* Bright icy-blue puzzle floor matching mockup */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[width + 0.1, 0.08, height + 0.1]} />
        <meshStandardMaterial color="#b8d9f8" roughness={0.55} metalness={0.05} />
      </mesh>
      {/* Crisp tile grid lines */}
      <gridHelper
        args={[Math.max(width, height), Math.max(width, height), '#93c5fd', '#93c5fd']}
        position={[0, 0.024, 0]}
        scale={[width / Math.max(width, height), 1, height / Math.max(width, height)]}
      />
    </group>
  );
};
