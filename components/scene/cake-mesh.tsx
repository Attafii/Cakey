'use client';

import { memo, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CakeConfig } from '@/lib/types';

const TIER_HEIGHT = 0.48;
const TIER_GAP = 0.06;
const BODY_HEIGHT = 0.44;
const FROSTING_HEIGHT = 0.1;
const BODY_COLORS = ['#2b2034', '#211827'];

type CakeMeshProps = {
  config: CakeConfig;
  candlesOut: boolean;
};

export const CakeMesh = memo(function CakeMesh({ config, candlesOut }: CakeMeshProps) {
  const tiers = useMemo(() => {
    const count = Math.max(1, config.layers);
    const heightSpan = (count - 1) * (TIER_HEIGHT + TIER_GAP);

    return Array.from({ length: count }, (_, index) => {
      const radius = Math.max(0.78, 1.85 - index * 0.16);
      const y = index * (TIER_HEIGHT + TIER_GAP) - heightSpan / 2;

      return { radius, y };
    });
  }, [config.layers]);

  const topTier = tiers[tiers.length - 1];
  const candleRingRadius = Math.max(0.68, (topTier?.radius ?? 1.8) - 0.28);
  const candleCount = Math.max(1, config.candles);

  const candles = useMemo(() => {
    const topY = (topTier?.y ?? 0) + TIER_HEIGHT / 2 + 0.12;

    return Array.from({ length: candleCount }, (_, index) => {
      const angle = (index / candleCount) * Math.PI * 2;

      return {
        position: [Math.cos(angle) * candleRingRadius, topY + 0.1, Math.sin(angle) * candleRingRadius] as [number, number, number],
        seed: index
      };
    });
  }, [candleCount, candleRingRadius, topTier?.y]);

  return (
    <group>
      {tiers.map((tier, index) => (
        <group key={`${tier.radius}-${index}`} position={[0, tier.y, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[tier.radius, tier.radius - 0.04, BODY_HEIGHT, 64]} />
            <meshPhysicalMaterial
              color={BODY_COLORS[index % BODY_COLORS.length]}
              roughness={0.96}
              metalness={0.03}
              clearcoat={0.08}
            />
          </mesh>
          <mesh position={[0, BODY_HEIGHT / 2 - 0.01, 0]}>
            <cylinderGeometry args={[tier.radius + 0.02, tier.radius + 0.02, FROSTING_HEIGHT, 64]} />
            <meshPhysicalMaterial
              color={config.frostingColor}
              roughness={config.roughness}
              metalness={config.metalness}
              clearcoat={0.56}
              clearcoatRoughness={0.12}
            />
          </mesh>
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, (topTier?.y ?? 0) - 0.04, 0]}>
        <circleGeometry args={[Math.max(2.2, (topTier?.radius ?? 1.8) + 0.45), 64]} />
        <meshStandardMaterial color="#0d0e14" roughness={1} metalness={0.03} />
      </mesh>
      {candles.map((candle) => (
        <Candle key={candle.seed} position={candle.position} blown={candlesOut} seed={candle.seed} />
      ))}
    </group>
  );
});

type CandleProps = {
  position: [number, number, number];
  blown: boolean;
  seed: number;
};

function Candle({ position, blown, seed }: CandleProps) {
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!flameRef.current) {
      return;
    }

    const flicker = blown ? 0.01 : 1 + Math.sin(clock.elapsedTime * 11 + seed) * 0.08;
    const currentScale = flameRef.current.scale.x || 1;
    flameRef.current.scale.setScalar(THREE.MathUtils.lerp(currentScale, flicker, blown ? 0.18 : 0.24));
  });

  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.06, 0.07, 0.34, 14]} />
        <meshPhysicalMaterial color="#f2efe8" roughness={0.48} metalness={0.02} />
      </mesh>
      <mesh ref={flameRef} position={[0, 0.28, 0]}>
        <coneGeometry args={[0.1, 0.24, 14]} />
        <meshStandardMaterial
          color={blown ? '#334155' : '#ffd68a'}
          emissive={blown ? '#000000' : '#ff9f2f'}
          emissiveIntensity={blown ? 0 : 1.8}
          transparent
          opacity={blown ? 0 : 1}
          roughness={0.25}
          metalness={0}
        />
      </mesh>
      <pointLight intensity={blown ? 0 : 0.7} distance={2.2} color="#ffc57b" />
    </group>
  );
}