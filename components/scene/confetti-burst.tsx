'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

type ConfettiBurstProps = {
  seed: number;
  active: boolean;
};

type BurstState = {
  positions: Float32Array;
  velocities: Float32Array;
  colors: Float32Array;
  random: () => number;
};

const BURST_COUNT = 5;
const PARTICLES_PER_BURST = 48;
const PARTICLE_COUNT = BURST_COUNT * PARTICLES_PER_BURST;
const FIREWORK_PALETTE = [
  new THREE.Color('#fff0b5'),
  new THREE.Color('#ffd16a'),
  new THREE.Color('#ff8ac4'),
  new THREE.Color('#80e8ff'),
  new THREE.Color('#a98eff')
];

function mulberry32(seed: number) {
  let value = seed || 1;

  return () => {
    value += 0x6d2b79f5;
    let t = Math.imul(value ^ (value >>> 15), value | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function spawnParticle(burst: BurstState, index: number) {
  const random = burst.random;
  const offset = index * 3;
  const shellIndex = index % BURST_COUNT;
  const shellAngle = (shellIndex / BURST_COUNT) * Math.PI * 2 + (random() - 0.5) * 0.22;
  const shellRadius = 2.25 + random() * 0.9;
  const originX = Math.cos(shellAngle) * shellRadius;
  const originY = 1.55 + random() * 0.9;
  const originZ = Math.sin(shellAngle) * shellRadius;
  const spreadAngle = random() * Math.PI * 2;
  const spreadSpeed = 0.9 + random() * 2.2;

  burst.positions[offset] = originX + (random() - 0.5) * 0.08;
  burst.positions[offset + 1] = originY + (random() - 0.5) * 0.08;
  burst.positions[offset + 2] = originZ + (random() - 0.5) * 0.08;

  burst.velocities[offset] = Math.cos(spreadAngle) * spreadSpeed;
  burst.velocities[offset + 1] = 1.35 + random() * 2.05;
  burst.velocities[offset + 2] = Math.sin(spreadAngle) * spreadSpeed;

  const color = FIREWORK_PALETTE[Math.floor(random() * FIREWORK_PALETTE.length)].clone().lerp(new THREE.Color('#ffffff'), 0.16 + random() * 0.18);
  burst.colors[offset] = color.r;
  burst.colors[offset + 1] = color.g;
  burst.colors[offset + 2] = color.b;
}

function createBurst(seed: number) {
  const random = mulberry32(seed + 11);
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const velocities = new Float32Array(PARTICLE_COUNT * 3);
  const colors = new Float32Array(PARTICLE_COUNT * 3);

  const burst = { positions, velocities, colors, random };

  for (let index = 0; index < PARTICLE_COUNT; index += 1) {
    spawnParticle(burst, index);
  }

  return burst;
}

export function ConfettiBurst({ seed, active }: ConfettiBurstProps) {
  const geometryRef = useRef<THREE.BufferGeometry>(null);
  const burst = useMemo(() => createBurst(seed), [seed]);

  useFrame((_, delta) => {
    const geometry = geometryRef.current;
    if (!active || !geometry) {
      return;
    }

    const positionAttribute = geometry.getAttribute('position') as THREE.BufferAttribute;
    const colorAttribute = geometry.getAttribute('color') as THREE.BufferAttribute;
    const positions = positionAttribute.array as Float32Array;

    for (let index = 0; index < PARTICLE_COUNT; index += 1) {
      const offset = index * 3;

      burst.velocities[offset + 1] -= 1.25 * delta;
      burst.velocities[offset] *= 0.996;
      burst.velocities[offset + 1] *= 0.993;
      burst.velocities[offset + 2] *= 0.996;

      positions[offset] += burst.velocities[offset] * delta;
      positions[offset + 1] += burst.velocities[offset + 1] * delta;
      positions[offset + 2] += burst.velocities[offset + 2] * delta;

      if (positions[offset + 1] < -0.75 || positions[offset] * positions[offset] + positions[offset + 2] * positions[offset + 2] > 49) {
        spawnParticle(burst, index);
      }
    }

    positionAttribute.needsUpdate = true;
    colorAttribute.needsUpdate = true;
  });

  if (!active) {
    return null;
  }

  return (
    <points position={[0, 1.52, 0]} frustumCulled={false}>
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute attach="attributes-position" args={[burst.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[burst.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.11} sizeAttenuation transparent opacity={0.98} depthWrite={false} vertexColors blending={THREE.AdditiveBlending} />
    </points>
  );
}