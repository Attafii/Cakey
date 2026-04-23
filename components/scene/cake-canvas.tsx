'use client';

import { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Float, OrbitControls, Sparkles } from '@react-three/drei';
import { CakeMesh } from './cake-mesh';
import { ConfettiBurst } from './confetti-burst';
import { cn } from '../../lib/utils';
import { useCakeStore } from '../../lib/store/cake-store';

const CAKE_SCALE = 1.08;

function CelebrationAura({ active }: { active: boolean }) {
  const warmLight = useRef<THREE.PointLight>(null);
  const coolLight = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const warm = warmLight.current;
    const cool = coolLight.current;

    if (!warm || !cool) {
      return;
    }

    const pulse = 1 + Math.sin(clock.elapsedTime * 2.1) * 0.09;

    warm.intensity = active ? 1.25 * pulse : 0.42;
    cool.intensity = active ? 0.65 + Math.cos(clock.elapsedTime * 1.6) * 0.08 : 0.2;

    warm.position.set(Math.sin(clock.elapsedTime * 0.42) * 0.3, 2.2 + Math.sin(clock.elapsedTime * 0.9) * 0.1, 2.5 + Math.cos(clock.elapsedTime * 0.5) * 0.2);
    cool.position.set(-3.6 + Math.cos(clock.elapsedTime * 0.35) * 0.2, 4.4, -2.1 + Math.sin(clock.elapsedTime * 0.4) * 0.2);
  });

  return (
    <>
      <pointLight ref={warmLight} position={[0, 2.2, 2.5]} intensity={0.42} distance={18} decay={2} color="#ffe1b1" />
      <pointLight ref={coolLight} position={[-3.6, 4.4, -2.1]} intensity={0.2} distance={18} decay={2} color="#9bb7ff" />
      <Sparkles
        count={active ? 96 : 28}
        scale={12}
        size={active ? 2.2 : 1.35}
        speed={active ? 0.48 : 0.18}
        opacity={0.65}
        color={active ? '#fff2cf' : '#eef4ff'}
        noise={0.72}
      />
    </>
  );
}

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
      <fog attach="fog" args={['#05070c', 7.5, 18]} />
      <ambientLight intensity={0.94} />
      <directionalLight position={[6, 8, 6]} intensity={1.9} color="#fff0df" />
      <spotLight position={[-4, 10, 4]} angle={0.45} penumbra={0.75} intensity={1.9} color="#88a5ff" />
      <CelebrationAura active={revealed} />
      <Suspense fallback={null}>
        <Float speed={0.8} rotationIntensity={0.08} floatIntensity={0.18}>
          <group position={[0, -0.56, 0]} scale={CAKE_SCALE}>
            {revealed ? <pointLight position={[0, 4.25, 1.35]} intensity={0.9} distance={14} color="#ffe7b8" /> : null}
            <CakeMesh config={config} candlesOut={revealed} />
            <ConfettiBurst key={confettiSeed} seed={confettiSeed} active={revealed} />
          </group>
        </Float>
        <ContactShadows position={[0, -2.35, 0]} opacity={0.38} scale={14} blur={2.4} far={11} resolution={256} />
        <Environment preset="studio" />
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