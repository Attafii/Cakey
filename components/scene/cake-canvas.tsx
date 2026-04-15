'use client';

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Float, OrbitControls } from '@react-three/drei';
import { CakeMesh } from './cake-mesh';
import { ConfettiBurst } from './confetti-burst';
import { cn } from '../../lib/utils';
import { useCakeStore } from '../../lib/store/cake-store';

const CAKE_SCALE = 1.08;

type CakeCanvasProps = {
  className?: string;
};

export function CakeCanvas({ className }: CakeCanvasProps) {
  const config = useCakeStore((state) => state.config);
  const revealed = useCakeStore((state) => state.revealed);
  const confettiSeed = useCakeStore((state) => state.confettiSeed);

  return (
    <Canvas
      className={cn('absolute inset-0', className)}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 2.8, 8.2], fov: 35 }}
    >
      <color attach="background" args={['#05070c']} />
      <fog attach="fog" args={['#05070c', 8, 18]} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[6, 8, 6]} intensity={2.2} color="#fff0df" />
      <spotLight position={[-4, 10, 4]} angle={0.45} penumbra={0.7} intensity={2.4} color="#88a5ff" />
      <Suspense fallback={null}>
        <Float speed={0.8} rotationIntensity={0.08} floatIntensity={0.18}>
          <group position={[0, -0.56, 0]} scale={CAKE_SCALE}>
            {revealed ? <pointLight position={[0, 4.25, 1.35]} intensity={0.9} distance={14} color="#ffe7b8" /> : null}
            <CakeMesh config={config} candlesOut={revealed} />
            <ConfettiBurst key={confettiSeed} seed={confettiSeed} active={revealed} />
          </group>
        </Float>
        <ContactShadows position={[0, -2.35, 0]} opacity={0.38} scale={14} blur={2.4} far={11} resolution={256} />
        <Environment preset="city" />
      </Suspense>
      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        enableDamping
        screenSpacePanning
        target={[0, 0.15, 0]}
        minDistance={4.4}
        maxDistance={15}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 1.9}
        rotateSpeed={0.45}
        zoomSpeed={0.65}
        panSpeed={0.7}
      />
    </Canvas>
  );
}