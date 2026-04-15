'use client';

import { memo, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CakeConfig } from '../../lib/types';
import { CakeTopper } from './cake-topper';

const TIER_HEIGHT = 0.62;
const TIER_GAP = 0.08;
const BODY_HEIGHT = 0.54;
const FROSTING_HEIGHT = 0.16;
type Drip = {
  key: string;
  position: [number, number, number];
  radius: number;
  height: number;
};

function mulberry32(seed: number) {
  let value = seed || 1;

  return () => {
    value += 0x6d2b79f5;
    let t = Math.imul(value ^ (value >>> 15), value | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createDrips(radius: number, tierY: number, seed: number): Drip[] {
  const random = mulberry32(seed + 17);
  const dripCount = Math.max(5, Math.round(radius * 2.1));

  return Array.from({ length: dripCount }, (_, index) => {
    const angle = (index / dripCount) * Math.PI * 2 + (random() - 0.5) * 0.1;
    const dripRadius = 0.018 + random() * 0.012;
    const dripHeight = 0.06 + random() * 0.08;
    const edgeRadius = radius - dripRadius * 0.95 + (random() - 0.5) * 0.008;
    const y = tierY + BODY_HEIGHT / 2 + FROSTING_HEIGHT * 0.03 - dripHeight * 0.48;

    return {
      key: `${seed}-${index}`,
      position: [Math.cos(angle) * edgeRadius, y, Math.sin(angle) * edgeRadius],
      radius: dripRadius,
      height: dripHeight
    };
  });
}

type CakeMeshProps = {
  config: CakeConfig;
  candlesOut: boolean;
};

export const CakeMesh = memo(function CakeMesh({ config, candlesOut }: CakeMeshProps) {
  const bodyColors = useMemo(() => {
    const baseColor = new THREE.Color(config.cakeColor);
    return [
      baseColor.clone().multiplyScalar(0.86),
      baseColor.clone().multiplyScalar(0.96),
      baseColor.clone().lerp(new THREE.Color('#ffffff'), 0.08)
    ];
  }, [config.cakeColor]);

  const tiers = useMemo(() => {
    const count = Math.max(1, config.layers);
    const heightSpan = (count - 1) * (TIER_HEIGHT + TIER_GAP);

    return Array.from({ length: count }, (_, index) => {
      const radius = Math.max(0.88, 2.45 - index * 0.2);
      const y = index * (TIER_HEIGHT + TIER_GAP) - heightSpan / 2;

      return { radius, y };
    });
  }, [config.layers]);

  const topTier = tiers[tiers.length - 1];
  const candleRingRadius = Math.max(0.72, (topTier?.radius ?? 2.2) - 0.38);
  const candleCount = Math.max(1, config.candles);

  const candles = useMemo(() => {
    const topY = (topTier?.y ?? 0) + BODY_HEIGHT / 2 + FROSTING_HEIGHT + 0.06;

    return Array.from({ length: candleCount }, (_, index) => {
      const angle = (index / candleCount) * Math.PI * 2;

      return {
        position: [Math.cos(angle) * candleRingRadius, topY + 0.18, Math.sin(angle) * candleRingRadius] as [number, number, number],
        seed: index
      };
    });
  }, [candleCount, candleRingRadius, topTier?.y]);

  const drips = useMemo(() => {
    return tiers.flatMap((tier, index) => createDrips(tier.radius, tier.y, index));
  }, [tiers]);

  const topperWidth = Math.max(2.7, Math.min(3.8, Math.max(config.cakeName.length * 0.13, config.cakeText.length * 0.09)));
  const topperY = (topTier?.y ?? 0) + BODY_HEIGHT / 2 + FROSTING_HEIGHT + 0.92;

  return (
    <group>
      {tiers.map((tier, index) => (
        <group key={`${tier.radius}-${index}`} position={[0, tier.y, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[tier.radius, tier.radius - 0.06, BODY_HEIGHT, 72]} />
            <meshPhysicalMaterial
              color={bodyColors[index % bodyColors.length]}
              roughness={0.9}
              metalness={0.02}
              clearcoat={0.04}
            />
          </mesh>
          <mesh position={[0, BODY_HEIGHT / 2 - 0.01, 0]}>
            <cylinderGeometry args={[tier.radius + 0.04, tier.radius + 0.06, FROSTING_HEIGHT, 72]} />
            <meshPhysicalMaterial
              color={config.frostingColor}
              roughness={Math.min(0.9, config.roughness + 0.12)}
              metalness={config.metalness * 0.35}
              clearcoat={0.72}
              clearcoatRoughness={0.08}
            />
          </mesh>
          {drips
            .filter((drip) => drip.key.startsWith(`${index}-`))
            .map((drip) => (
              <mesh key={drip.key} position={drip.position} castShadow receiveShadow>
                <cylinderGeometry args={[drip.radius * 1.08, drip.radius * 0.82, drip.height, 10]} />
                <meshPhysicalMaterial
                  color={config.frostingColor}
                  roughness={Math.min(0.88, config.roughness + 0.08)}
                  metalness={config.metalness * 0.22}
                  clearcoat={0.55}
                  clearcoatRoughness={0.12}
                />
              </mesh>
            ))}
        </group>
      ))}
      <group position={[0, (tiers[0]?.y ?? 0) - BODY_HEIGHT / 2 - 0.42, 0]}>
        <mesh position={[0, -0.03, 0]} receiveShadow>
          <cylinderGeometry args={[2.72, 2.86, 0.08, 80]} />
          <meshPhysicalMaterial color="#efe8e0" roughness={0.98} metalness={0.01} clearcoat={0.02} />
        </mesh>
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <cylinderGeometry args={[2.5, 2.58, 0.035, 80]} />
          <meshPhysicalMaterial color="#ddd3ca" roughness={0.92} metalness={0.02} clearcoat={0.03} />
        </mesh>
      </group>
      {config.cakeName.trim() || config.cakeText.trim() ? (
        <CakeTopper cakeName={config.cakeName} cakeText={config.cakeText} position={[0, topperY, 0]} width={topperWidth} />
      ) : null}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, (topTier?.y ?? 0) + BODY_HEIGHT / 2 + 0.02, 0]}>
        <circleGeometry args={[Math.max(1.6, (topTier?.radius ?? 2.2) * 0.9), 64]} />
        <meshStandardMaterial color="#f3ece6" roughness={0.88} metalness={0.02} />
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
        <cylinderGeometry args={[0.055, 0.065, 0.44, 14]} />
        <meshPhysicalMaterial color="#f7f2ea" roughness={0.42} metalness={0.02} clearcoat={0.08} />
      </mesh>
      <mesh ref={flameRef} position={[0, 0.37, 0]}>
        <coneGeometry args={[0.11, 0.28, 14]} />
        <meshStandardMaterial
          color={blown ? '#334155' : '#ffd68a'}
          emissive={blown ? '#000000' : '#ff9f2f'}
          emissiveIntensity={blown ? 0 : 2}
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