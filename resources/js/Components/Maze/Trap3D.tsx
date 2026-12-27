import React from 'react';
import type { Position } from '@/Types/maze';

interface Trap3DProps {
  traps: Position[];
  width: number;
  height: number;
}

export const Trap3D: React.FC<Trap3DProps> = ({ traps, width, height }) => {
  const offsetX = -width / 2 + 0.5;
  const offsetZ = -height / 2 + 0.5;

  return (
    <group>
      {traps.map((t, idx) => {
        const x = offsetX + t.col;
        const z = offsetZ + t.row;
        return (
          <group key={`trap-${t.row}-${t.col}-${idx}`} position={[x, 0.04, z]}>
            {/* Red hazard pad */}
            <mesh receiveShadow>
              <boxGeometry args={[0.76, 0.05, 0.76]} />
              <meshStandardMaterial
                color="#ef4444"
                emissive="#dc2626"
                emissiveIntensity={0.35}
                roughness={0.35}
              />
            </mesh>
            {/* White warning triangle marker */}
            <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.16, 0.24, 3]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
