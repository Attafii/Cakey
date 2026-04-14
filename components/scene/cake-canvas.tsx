'use client';

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Float, OrbitControls } from '@react-three/drei';
import { CakeMesh } from '@/components/scene/cake-mesh';
import { ConfettiBurst } from '@/components/scene/confetti-burst';
import { cn } from '@/lib/utils';
import { useCakeStore } from '@/lib/store/cake-store';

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
      camera={{ position: [0, 2.35, 8], fov: 36 }}
    >
      <color attach="background" args={['#05070c']} />
      <fog attach="fog" args={['#05070c', 9, 20]} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[6, 8, 6]} intensity={2.2} color="#fff0df" />
      <spotLight position={[-4, 10, 4]} angle={0.45} penumbra={0.7} intensity={2.4} color="#88a5ff" />
      <Suspense fallback={null}>
        <Float speed={1.2} rotationIntensity={0.12} floatIntensity={0.55}>
          <group position={[0, -0.7, 0]}>
            <CakeMesh config={config} candlesOut={revealed} />
            <ConfettiBurst key={confettiSeed} seed={confettiSeed} active={revealed} />
          </group>
        </Float>
        <ContactShadows position={[0, -2.35, 0]} opacity={0.38} scale={12} blur={2.2} far={10} resolution={256} />
        <Environment preset="city" />
      </Suspense>
      <OrbitControls enablePan={false} enableZoom={false} enableRotate minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 2.25} rotateSpeed={0.45} />
    </Canvas>
  );
}