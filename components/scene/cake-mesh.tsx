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

type FrostingDollop = {
  key: string;
  position: [number, number, number];
  scale: number;
};

type Sprinkle = {
  key: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  color: string;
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

function createFrostingDollops(radius: number, tierY: number, seed: number): FrostingDollop[] {
  const random = mulberry32(seed + 41);
  const dollopCount = Math.max(10, Math.round(radius * 9.5));

  return Array.from({ length: dollopCount }, (_, index) => {
    const angle = (index / dollopCount) * Math.PI * 2 + (random() - 0.5) * 0.15;
    const edgeRadius = radius + 0.025 + random() * 0.08;
    const height = tierY + BODY_HEIGHT / 2 + FROSTING_HEIGHT * (0.18 + random() * 0.18);

    return {
      key: `${seed}-dollop-${index}`,
      position: [Math.cos(angle) * edgeRadius, height, Math.sin(angle) * edgeRadius],
      scale: 0.1 + random() * 0.1
    };
  });
}

function createSprinkles(radius: number, tierY: number, seed: number): Sprinkle[] {
  const random = mulberry32(seed + 97);
  const palette = ['#ff7f95', '#ffd166', '#8ee3ff', '#c8afff', '#fff3cf'];
  const sprinkleCount = Math.max(18, Math.round(radius * 12));
  const topY = tierY + BODY_HEIGHT / 2 + FROSTING_HEIGHT + 0.03;

  return Array.from({ length: sprinkleCount }, (_, index) => {
    const angle = (index / sprinkleCount) * Math.PI * 2 + (random() - 0.5) * 0.22;
    const ring = radius * (0.42 + random() * 0.28);

    return {
      key: `${seed}-sprinkle-${index}`,
      position: [Math.cos(angle) * ring, topY + (random() - 0.5) * 0.02, Math.sin(angle) * ring],
      rotation: [random() * Math.PI, angle + Math.PI / 2, random() * Math.PI],
      scale: 0.7 + random() * 0.65,
      color: palette[index % palette.length]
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

  const frostingColors = useMemo(() => {
    const baseColor = new THREE.Color(config.frostingColor);

    return {
      base: baseColor.clone().multiplyScalar(0.96),
      highlight: baseColor.clone().lerp(new THREE.Color('#fff8f0'), 0.3),
      sheen: baseColor.clone().lerp(new THREE.Color('#ffffff'), 0.55)
    };
  }, [config.frostingColor]);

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

  const frostingDollops = useMemo(() => {
    return tiers.flatMap((tier, index) => createFrostingDollops(tier.radius, tier.y, index));
  }, [tiers]);

  const sprinkles = useMemo(() => {
    if (!topTier) {
      return [];
    }

    return createSprinkles(topTier.radius, topTier.y, tiers.length + 1);
  }, [tiers.length, topTier]);

  const topperWidth = Math.max(
    3.15,
    Math.min(4.55, Math.max(config.cakeName.length * 0.13, config.cakeText.length * 0.09, config.occasion.length * 0.12) + (config.topperImage ? 0.35 : 0))
  );
  const topperY = (topTier?.y ?? 0) + BODY_HEIGHT / 2 + FROSTING_HEIGHT + 0.96;

  return (
    <group>
      {tiers.map((tier, index) => (
        <group key={`${tier.radius}-${index}`} position={[0, tier.y, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[tier.radius, tier.radius - 0.02, BODY_HEIGHT, 96]} />
            <meshPhysicalMaterial
              color={bodyColors[index % bodyColors.length]}
              roughness={0.88}
              metalness={0.02}
              clearcoat={0.05}
            />
          </mesh>
          <mesh position={[0, BODY_HEIGHT / 2 - 0.01, 0]}>
            <cylinderGeometry args={[tier.radius + 0.05, tier.radius + 0.08, FROSTING_HEIGHT, 96]} />
            <meshPhysicalMaterial
              color={frostingColors.base}
              roughness={Math.min(0.94, config.roughness + 0.12)}
              metalness={config.metalness * 0.28}
              clearcoat={0.78}
              clearcoatRoughness={0.08}
              sheen={0.3}
              sheenColor={frostingColors.highlight}
              sheenRoughness={0.62}
            />
          </mesh>
          {index === tiers.length - 1 ? (
            <mesh position={[0, BODY_HEIGHT / 2 + 0.12, 0]} scale={[tier.radius * 0.72, 0.16, tier.radius * 0.72]}>
              <sphereGeometry args={[1, 28, 16]} />
              <meshPhysicalMaterial
                color={frostingColors.highlight}
                roughness={0.84}
                metalness={config.metalness * 0.18}
                clearcoat={0.68}
                clearcoatRoughness={0.08}
                sheen={0.4}
                sheenColor={frostingColors.sheen}
              />
            </mesh>
          ) : null}
          {frostingDollops
            .filter((dollop) => dollop.key.startsWith(`${index}-`))
            .map((dollop) => (
              <mesh key={dollop.key} position={dollop.position} scale={[dollop.scale * 1.18, dollop.scale * 0.84, dollop.scale * 1.18]} castShadow receiveShadow>
                <sphereGeometry args={[1, 12, 10]} />
                <meshPhysicalMaterial
                  color={frostingColors.highlight}
                  roughness={0.9}
                  metalness={config.metalness * 0.12}
                  clearcoat={0.58}
                  clearcoatRoughness={0.12}
                  sheen={0.32}
                  sheenColor={frostingColors.sheen}
                />
              </mesh>
            ))}
          {drips
            .filter((drip) => drip.key.startsWith(`${index}-`))
            .map((drip) => (
              <mesh key={drip.key} position={drip.position} castShadow receiveShadow>
                <cylinderGeometry args={[drip.radius * 1.08, drip.radius * 0.82, drip.height, 10]} />
                <meshPhysicalMaterial
                  color={frostingColors.base}
                  roughness={Math.min(0.88, config.roughness + 0.08)}
                  metalness={config.metalness * 0.22}
                  clearcoat={0.55}
                  clearcoatRoughness={0.12}
                />
              </mesh>
            ))}
          {index === tiers.length - 1
            ? sprinkles.map((sprinkle) => (
                <mesh key={sprinkle.key} position={sprinkle.position} rotation={sprinkle.rotation} scale={sprinkle.scale} castShadow receiveShadow>
                  <cylinderGeometry args={[0.025, 0.03, 0.11, 10]} />
                  <meshPhysicalMaterial color={sprinkle.color} roughness={0.38} metalness={0.04} clearcoat={0.15} />
                </mesh>
              ))
            : null}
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
      <CakeTopper config={config} position={[0, topperY, 0]} width={topperWidth} />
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
  const candleRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (candleRef.current) {
      const sway = blown ? 0.02 : Math.sin(clock.elapsedTime * 2.2 + seed * 0.7) * 0.04;
      candleRef.current.rotation.z = sway;
      candleRef.current.rotation.x = Math.cos(clock.elapsedTime * 1.5 + seed) * 0.02;
    }

    if (!flameRef.current) {
      return;
    }

    const flicker = blown ? 0.01 : 1 + Math.sin(clock.elapsedTime * 11 + seed) * 0.08;
    const currentScale = flameRef.current.scale.x || 1;
    flameRef.current.scale.setScalar(THREE.MathUtils.lerp(currentScale, flicker, blown ? 0.18 : 0.24));
  });

  return (
    <group ref={candleRef} position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.055, 0.065, 0.44, 14]} />
        <meshPhysicalMaterial color="#f7f2ea" roughness={0.42} metalness={0.02} clearcoat={0.08} />
      </mesh>
      <mesh position={[0, -0.1, 0.012]} scale={[0.72, 0.9, 0.72]} castShadow>
        <sphereGeometry args={[0.028, 8, 8]} />
        <meshPhysicalMaterial color="#eadfcf" roughness={0.64} metalness={0.01} clearcoat={0.04} />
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