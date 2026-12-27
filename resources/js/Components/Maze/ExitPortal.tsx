import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Position } from '@/Types/maze';

interface ExitPortalProps {
  goal: Position;
  width: number;
  height: number;
}

export const ExitPortal: React.FC<ExitPortalProps> = ({ goal, width, height }) => {
  const glowRef = useRef<THREE.Mesh>(null);
  const x = -width / 2 + 0.5 + goal.col;
  const z = -height / 2 + 0.5 + goal.row;

  useFrame((state) => {
    if (!glowRef.current) return;
    const mat = glowRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 0.8 + Math.sin(state.clock.elapsedTime * 3) * 0.35;
  });

  return (
    <group position={[x, 0.04, z]}>
      {/* Green floor pad */}
      <mesh receiveShadow>
        <boxGeometry args={[0.8, 0.05, 0.8]} />
        <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={0.45} />
      </mesh>
      {/* Portal frame */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[0.62, 0.78, 0.12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
      {/* Glowing emerald inner portal */}
      <mesh ref={glowRef} position={[0, 0.42, 0]}>
        <boxGeometry args={[0.46, 0.62, 0.15]} />
        <meshStandardMaterial
          color="#4ade80"
          emissive="#22c55e"
          emissiveIntensity={1.0}
          roughness={0.15}
        />
      </mesh>
    </group>
  );
};
