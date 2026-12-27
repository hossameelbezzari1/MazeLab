import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Position } from '@/Types/maze';

interface Robot3DProps {
  position: Position;
  width: number;
  height: number;
}

export const Robot3D: React.FC<Robot3DProps> = ({ position, width, height }) => {
  const groupRef = useRef<THREE.Group>(null);
  const targetRef = useRef(new THREE.Vector3());

  const targetX = -width / 2 + 0.5 + position.col;
  const targetZ = -height / 2 + 0.5 + position.row;
  targetRef.current.set(targetX, 0.32, targetZ);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = Math.min(1, delta * 14);
    groupRef.current.position.lerp(targetRef.current, t);
    groupRef.current.position.y = 0.32 + Math.sin(state.clock.elapsedTime * 4) * 0.03;
  });

  return (
    <group ref={groupRef} position={[targetX, 0.32, targetZ]}>
      {/* Main white body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.42, 0.44]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.15} />
      </mesh>
      {/* Cyan accent belt */}
      <mesh position={[0, -0.08, 0]}>
        <boxGeometry args={[0.5, 0.08, 0.46]} />
        <meshStandardMaterial color="#06b6d4" emissive="#0891b2" emissiveIntensity={0.35} />
      </mesh>
      {/* Dark screen visor */}
      <mesh position={[0, 0.05, 0.21]}>
        <boxGeometry args={[0.34, 0.18, 0.04]} />
        <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.5} />
      </mesh>
      {/* Glowing cyan eyes */}
      <mesh position={[-0.08, 0.06, 0.235]}>
        <sphereGeometry args={[0.038, 12, 12]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0.08, 0.06, 0.235]}>
        <sphereGeometry args={[0.038, 12, 12]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.6} />
      </mesh>
      {/* Antenna stem & glowing tip */}
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.14, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.2} />
      </mesh>
      {/* Wheels */}
      <mesh position={[-0.26, -0.16, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.07, 16]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
      <mesh position={[0.26, -0.16, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.07, 16]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
    </group>
  );
};
