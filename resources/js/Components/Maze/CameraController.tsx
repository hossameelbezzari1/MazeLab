import React, { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraView } from '@/Types/simulation';

interface CameraControllerProps {
  view: CameraView;
  resetSignal: number;
  mazeSize: number;
}

export const CameraController: React.FC<CameraControllerProps> = ({
  view,
  resetSignal,
  mazeSize,
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  useEffect(() => {
    const dist = Math.max(12.5, mazeSize * 1.42);
    if (view === 'top') {
      camera.position.set(0, dist * 1.25, 0.01);
    } else {
      camera.position.set(dist * 0.78, dist * 0.88, dist * 0.78);
    }
    camera.lookAt(0, 0, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [view, resetSignal, mazeSize, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2.1}
      minDistance={6}
      maxDistance={45}
    />
  );
};
