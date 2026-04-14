'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

type ConfettiBurstProps = {
  seed: number;
  active: boolean;
};

const PARTICLE_COUNT = 180;

function mulberry32(seed: number) {
  let value = seed || 1;

  return () => {
    value += 0x6d2b79f5;
    let t = Math.imul(value ^ (value >>> 15), value | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createBurst(seed: number) {
  const random = mulberry32(seed + 11);
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const velocities = new Float32Array(PARTICLE_COUNT * 3);
  const colors = new Float32Array(PARTICLE_COUNT * 3);

  const palette = [
    new THREE.Color('#ffd98a'),
    new THREE.Color('#ff9ec4'),
    new THREE.Color('#89e8d3'),
    new THREE.Color('#c7c2ff')
  ];

  for (let index = 0; index < PARTICLE_COUNT; index += 1) {
    const offset = index * 3;
    const spread = 0.18 + random() * 0.3;
    const angle = random() * Math.PI * 2;

    positions[offset] = (random() - 0.5) * 0.12;
    positions[offset + 1] = (random() - 0.5) * 0.12;
    positions[offset + 2] = (random() - 0.5) * 0.12;

    velocities[offset] = Math.cos(angle) * spread * (0.8 + random() * 1.6);
    velocities[offset + 1] = 1.2 + random() * 1.8;
    velocities[offset + 2] = Math.sin(angle) * spread * (0.8 + random() * 1.6);

    const color = palette[Math.floor(random() * palette.length)].clone().lerp(new THREE.Color('#ffffff'), random() * 0.18);
    colors[offset] = color.r;
    colors[offset + 1] = color.g;
    colors[offset + 2] = color.b;
  }

  return { positions, velocities, colors, random };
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
    const positions = positionAttribute.array as Float32Array;

    for (let index = 0; index < PARTICLE_COUNT; index += 1) {
      const offset = index * 3;

      burst.velocities[offset + 1] -= 2.2 * delta;
      burst.velocities[offset] *= 0.992;
      burst.velocities[offset + 1] *= 0.992;
      burst.velocities[offset + 2] *= 0.992;

      positions[offset] += burst.velocities[offset] * delta;
      positions[offset + 1] += burst.velocities[offset + 1] * delta;
      positions[offset + 2] += burst.velocities[offset + 2] * delta;

      if (positions[offset + 1] < -0.4) {
        positions[offset + 1] = -0.4 + burst.random() * 0.04;
        burst.velocities[offset + 1] *= -0.25;
        burst.velocities[offset] *= 0.88;
        burst.velocities[offset + 2] *= 0.88;
      }
    }

    positionAttribute.needsUpdate = true;
  });

  if (!active) {
    return null;
  }

  return (
    <points position={[0, 1.18, 0]} frustumCulled={false}>
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute attach="attributes-position" args={[burst.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[burst.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.09} sizeAttenuation transparent opacity={0.96} depthWrite={false} vertexColors />
    </points>
  );
}