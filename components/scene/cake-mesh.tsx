'use client';

import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CakeConfig } from '../../lib/types';
import { CakeTopper } from './cake-topper';
import {
  BOARD_BOTTOM, BOARD_RADIUS, CANDLE_HEIGHT, TAU,
  createIcing, createRandom, createRosette, getCakeLayout, lathe
} from './cake-shape';

type Placement = {
  x: number; y: number; z: number; scale?: [number, number, number];
  rotation?: [number, number, number]; color?: string;
};

type CakeLayout = ReturnType<typeof getCakeLayout>;

function placeRing(radius: number, angle: number, y: number): Placement {
  return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
}

function buildDecorations(layout: CakeLayout, candleCount: number, themeId: string | null, garnish: CakeConfig['garnish']) {
  const candles = Array.from({ length: candleCount }, (_, i) => placeRing(
    layout.top.radius * 0.64, (i + 0.38) * TAU / candleCount, layout.surface
  ));
  const piping: Placement[] = [];
  const pearls: Placement[] = [];
  const berries: Placement[] = [];
  const leaves: Placement[] = [];
  const berryTheme = garnish === 'berries' || ((!garnish || garnish === 'auto') && ['anniversary', 'summer-spark', 'spring-bloom', 'autumn-toast'].some((id) => id === themeId));
  const random = createRandom(1827 + layout.tiers.length);
  const candy = themeId === 'graduation' || themeId === 'winter-sparkle'
    ? ['#c9dcff', '#9badd0', '#f8f1dd']
    : ['#dc7e98', '#ecc890', '#c0a4d7', '#eaddb4'];
  layout.tiers.forEach((tier, index) => {
    const top = index === layout.tiers.length - 1;
    const count = Math.round(tier.radius * (top ? 11 : 8));
    for (let i = 0; i < count; i++) {
      const angle = (i + 0.2 * random()) * TAU / count;
      // Keep most of the intermediate tier ledge visible and avoid uniform piping walls.
      if (!top && Math.cos(angle * 3 + index) < -0.38) continue;
      const s = (top ? 0.9 : 0.62) * (0.91 + random() * 0.22);
      piping.push({
        ...placeRing(tier.radius - (top ? 0.095 : 0.077), angle, tier.y + 0.59),
        scale: [s, s, s], rotation: [0, angle * 2, 0]
      });
    }
  });
  function garnishRing(radius: number, angle: number, height: number) {
    return placeRing(radius, angle, height);
  }
  for (let i = 0; garnish !== 'minimal' && i < Math.round(layout.top.radius * (berryTheme ? 5 : 10)); i++) {
    const angle = (i + random() * 0.75) * TAU / Math.round(layout.top.radius * 10);
    const radius = layout.top.radius * (0.33 + random() * 0.2);
    const scale = 0.017 + random() * 0.017;
    pearls.push({
      ...garnishRing(radius, angle, layout.surface + scale * 0.42),
      scale: [scale * 2.1, scale * 0.9, scale * 0.9], rotation: [0, angle + random(), 0],
      color: candy[i % candy.length]
    });
  }
  if (berryTheme) {
    const decorRing = layout.top.radius * 0.79;
    [0.47, 2.2, 4.7].forEach((angle, cluster) => {
      for (let i = 0; i < 3; i++) {
        const scale = 0.052 + random() * 0.048;
        berries.push({
          ...garnishRing(decorRing - i * 0.085, angle + i * 0.115, layout.surface + scale * 0.67),
          scale: [scale * 0.94, scale * 1.16, scale],
          color: (cluster + i) % 3 === 0 ? '#864054' : (i % 2 === 0 ? '#c13c58' : '#394969')
        });
      }
      leaves.push({
        ...garnishRing(decorRing - 0.11, angle - 0.09, layout.surface + 0.035),
        scale: [0.12, 0.024, 0.046], rotation: [0.24, angle + 0.2, 0.12]
      });
    });
  }
  return { candles, piping, pearls, berries, leaves };
}

function combine(geometries: THREE.BufferGeometry[]) {
  const combined = mergeGeometries(geometries);
  geometries.forEach((geometry) => geometry.dispose());
  return combined;
}

function useCakeGeometries(layers: number) {
  const geometries = useMemo(() => {
    const { tiers } = getCakeLayout(layers);
    return {
      body: combine(tiers.map(({ radius: r, y }) => lathe([
        [0, 0], [r - 0.045, 0], [r - 0.016, 0.014], [r, 0.041],
        [r + 0.002, 0.10], [r - 0.002, 0.25], [r + 0.003, 0.42],
        [r - 0.008, 0.52], [r - 0.038, 0.55], [0, 0.55]
      ]).translate(0, y, 0))),
      filling: combine(tiers.map(({ radius: r, y }) => lathe([
        [r - 0.005, 0.192], [r + 0.007, 0.199], [r + 0.011, 0.212],
        [r + 0.009, 0.229], [r - 0.009, 0.238]
      ]).translate(0, y, 0))),
      frosting: combine(tiers.map(({ radius, y }, i) => createIcing(radius, i).translate(0, y, 0))),
      board: lathe([[0, BOARD_BOTTOM], [BOARD_RADIUS - 0.05, BOARD_BOTTOM], [BOARD_RADIUS, -0.083], [BOARD_RADIUS, -0.040], [BOARD_RADIUS - 0.036, -0.009], [BOARD_RADIUS - 0.08, 0], [0, 0]], 72),
      trim: lathe([[BOARD_RADIUS - 0.008, -0.077], [BOARD_RADIUS + 0.001, -0.074], [BOARD_RADIUS + 0.002, -0.065], [BOARD_RADIUS - 0.006, -0.061]], 72),
      rosette: createRosette(),
      pearl: new THREE.IcosahedronGeometry(1, 1),
      berry: new THREE.IcosahedronGeometry(1, 1),
      leaf: new THREE.SphereGeometry(1, 10, 6),
      wax: lathe([[0, -0.017], [0.04, -0.017], [0.042, 0.02], [0.034, CANDLE_HEIGHT - 0.024], [0.031, CANDLE_HEIGHT - 0.004], [0, CANDLE_HEIGHT - 0.01]], 16),
      wick: new THREE.CylinderGeometry(0.007, 0.008, 0.05, 6).translate(0, CANDLE_HEIGHT + 0.012, 0),
      flame: lathe([[0, 0], [0.028, 0.017], [0.041, 0.057], [0.028, 0.108], [0.014, 0.149], [0, 0.192]], 14).translate(0, CANDLE_HEIGHT + 0.035, 0),
      stick: new THREE.CylinderGeometry(0.018, 0.022, 0.34, 8)
    };
  }, [layers]);
  useEffect(() => () => Object.values(geometries).forEach((geometry) => geometry?.dispose()), [geometries]);
  return geometries;
}

function DetailBatch({ geometry, placements, color, roughness = 0.68, glow }: {
  geometry: THREE.BufferGeometry; placements: Placement[]; color: string | THREE.Color; roughness?: number; glow?: string;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    const tint = new THREE.Color();
    placements.forEach(({ x, y, z, scale, rotation, color: instanceColor }, i) => {
      transform.position.set(x, y, z);
      transform.rotation.set(...(rotation ?? [0, 0, 0]));
      transform.scale.set(...(scale ?? [1, 1, 1]));
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      if (instanceColor) mesh.setColorAt(i, tint.set(instanceColor));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [geometry, placements]);
  if (!placements.length) return null;
  return (
    <instancedMesh key={placements.length} ref={ref} args={[geometry, undefined, placements.length]}>
      <meshStandardMaterial color={color} roughness={roughness} emissive={glow} emissiveIntensity={glow ? 0.92 : 0} />
    </instancedMesh>
  );
}

export const CakeMesh = memo(function CakeMesh({ config, candlesOut }: { config: CakeConfig; candlesOut: boolean }) {
  const layout = useMemo(() => getCakeLayout(config.layers, config.bannerScale), [config.layers, config.bannerScale]);
  const geometry = useCakeGeometries(layout.tiers.length);
  const candleCount = Number.isFinite(config.candles) ? Math.min(12, Math.max(1, Math.round(config.candles))) : 4;
  const details = useMemo(() => buildDecorations(layout, candleCount, config.themeId, config.garnish), [layout, candleCount, config.themeId, config.garnish]);
  const frosting = useMemo(() => new THREE.Color(config.frostingColor), [config.frostingColor]);
  const body = useMemo(() => new THREE.Color(config.cakeColor), [config.cakeColor]);
  const filling = useMemo(() => frosting.clone().lerp(new THREE.Color('#fff1d7'), 0.29), [frosting]);
  const pipedCream = useMemo(() => frosting.clone().lerp(new THREE.Color('#fff2e4'), 0.16), [frosting]);
  const glaze = 0.53 + 0.35 * (Number.isFinite(config.roughness) ? config.roughness : 0.42);
  const trim = Number.isFinite(config.metalness) ? config.metalness : 0.18;

  const { body: bodyGeometry, frosting: frostingGeometry, filling: fillingGeometry } = geometry;
  if (!bodyGeometry || !frostingGeometry || !fillingGeometry) return null;
  return (
    <group>
      <mesh geometry={bodyGeometry}>
        <meshStandardMaterial color={body} roughness={0.89} />
      </mesh>
      <mesh geometry={fillingGeometry}>
        <meshStandardMaterial color={filling} roughness={0.81} />
      </mesh>
      <mesh geometry={frostingGeometry}>
        <meshStandardMaterial color={frosting} roughness={glaze} />
      </mesh>
      <mesh geometry={geometry.board}>
        <meshStandardMaterial color="#cfc0ad" roughness={0.83} />
      </mesh>
      <mesh geometry={geometry.trim}>
        <meshStandardMaterial color="#c39868" roughness={0.79 - trim * 0.38} metalness={trim * 0.53} />
      </mesh>
      <DetailBatch geometry={geometry.rosette} placements={details.piping} color={pipedCream} roughness={Math.min(0.94, glaze + 0.09)} />
      <DetailBatch geometry={geometry.pearl} placements={details.pearls} color="#ffffff" />
      <DetailBatch geometry={geometry.berry} placements={details.berries} color="#ffffff" />
      <DetailBatch geometry={geometry.leaf} placements={details.leaves} color="#578264" />
      <DetailBatch geometry={geometry.wax} placements={details.candles} color="#fff2d9" roughness={0.58} />
      <DetailBatch geometry={geometry.wick} placements={details.candles} color="#352530" />
      {!candlesOut ? <DetailBatch geometry={geometry.flame} placements={details.candles} color="#ffd889" glow="#ee8b3c" /> : null}
      {[-0.25, 0.25].map((fraction) => (
        <mesh geometry={geometry.stick} key={fraction} position={[Math.min(layout.topperWidth * 0.25, layout.top.radius * 0.65) * Math.sign(fraction), layout.surface + 0.158, layout.topperZ]}>
          <meshStandardMaterial color="#c59a66" roughness={0.77} />
        </mesh>
      ))}
      <CakeTopper config={config} position={[0, layout.topperY, layout.topperZ]} width={layout.topperWidth} height={layout.topperHeight} />
    </group>
  );
});
