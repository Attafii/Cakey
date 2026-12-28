import * as THREE from 'three';

export const TIER_HEIGHT = 0.60;
export const BOARD_RADIUS = 2.29;
export const BOARD_BOTTOM = -0.11;
export const CANDLE_HEIGHT = 0.39;
export const TOPPER_HEIGHT = 0.96;
export const TAU = Math.PI * 2;

export function getCakeLayout(layers: number, bannerScale = 1) {
  const count = Number.isFinite(layers) ? Math.max(1, Math.min(8, Math.round(layers))) : 4;
  const tiers = Array.from({ length: count }, (_, index) => ({ radius: 2.08 - 0.178 * index, y: index * TIER_HEIGHT }));
  const top = tiers[count - 1];
  const surface = top.y + TIER_HEIGHT;
  const scale = Number.isFinite(bannerScale) ? Math.max(0.8, Math.min(1.5, bannerScale)) : 1;
  const topperWidth = Math.min(2.42, top.radius * 2.6) * scale;
  const topperHeight = TOPPER_HEIGHT * scale;
  const topperY = surface + 0.66 + (topperHeight - TOPPER_HEIGHT) * 0.5;
  const topperZ = -top.radius * 0.40;
  const crown = topperY + topperHeight / 2 + 0.13;
  return { tiers, top, surface, topperWidth, topperHeight, topperY, topperZ, crown };
}

export function createRandom(seed: number) {
  let value = seed || 1;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), value | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function lathe(profile: readonly (readonly [number, number])[], segments = 48) {
  return new THREE.LatheGeometry(profile.map(([radius, y]) => new THREE.Vector2(radius, y)), segments);
}

function buildSurface(rings: number, segments: number, point: (ring: number, angle: number) => number[]) {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row < rings; row++) {
    for (let i = 0; i < segments; i++) {
      positions.push(...point(row, i * TAU / segments));
      if (row < rings - 1) {
        const a = row * segments + i;
        const b = row * segments + (i + 1) % segments;
        indices.push(a, a + segments, b, a + segments, b + segments, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Continuous buttercream with a few longer, hand-poured drips. */
export function createIcing(radius: number, seed: number) {
  const random = createRandom(seed * 117 + 517);
  const dripCount = Math.round(radius * 3.2);
  const drips = Array.from({ length: dripCount }, (_, i) => ({
    center: (i + 0.3 * random()) / dripCount * TAU,
    width: 0.075 + random() * 0.14,
    length: 0.055 + random() * 0.13
  }));
  const rings = [
    [radius - 0.018, 0.457, 1],
    [radius + 0.012, 0.465, 1],
    [radius + 0.029, 0.495, 0.91],
    [radius + 0.027, 0.529, 0.48],
    [radius + 0.021, 0.557, 0.12],
    [radius + 0.006, 0.582, 0],
    [radius - 0.025, 0.597, 0],
    [radius - 0.074, 0.602, 0],
    [0, TIER_HEIGHT, 0]
  ];
  return buildSurface(rings.length, 84, (row, theta) => {
    const [r, y, drip] = rings[row];
    let depth = 0.006 * Math.cos(theta * 13 + seed);
    for (const item of drips) {
      const delta = Math.atan2(Math.sin(theta - item.center), Math.cos(theta - item.center)) / item.width;
      depth += item.length * Math.exp(-delta * delta);
    }
    const radiusAt = r + (r ? 0.0025 * Math.sin(theta * 31 + seed) : 0);
    return [Math.cos(theta) * radiusAt, y - depth * drip, Math.sin(theta) * radiusAt];
  });
}

export function createRosette() {
  const profile = [[0.042, 0], [0.072, 0.016], [0.082, 0.044], [0.072, 0.081], [0.055, 0.112], [0.032, 0.147], [0.006, 0.171], [0, 0.178]];
  return buildSurface(profile.length, 18, (row, theta) => {
    const [radius, y] = profile[row];
    const r = radius * (1 + 0.16 * Math.cos(theta * 6 + y * 26));
    return [r * Math.cos(theta) + y * y * 0.62, y, r * Math.sin(theta)];
  });
}

/** Project the model envelope into the camera axes, including perspective depth. */
export function fitCakeDistance(layers: number, aspect: number, fov: number, direction: THREE.Vector3, bannerScale = 1) {
  const layout = getCakeLayout(layers, bannerScale);
  const center = new THREE.Vector3(0, (layout.crown + BOARD_BOTTOM) / 2, 0);
  const normal = direction.clone().normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(normal).normalize();
  if (right.lengthSq() < 1e-10) right.set(1, 0, 0);
  const up = normal.clone().cross(right);
  const vertical = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
  const horizontal = vertical * Math.max(0.15, aspect);
  const sample = new THREE.Vector3();
  let distance = 0;

  function ring(radius: number, low: number, high: number) {
    for (let i = 0; i < 48; i++) {
      const angle = i * TAU / 48;
      for (const y of [low, high]) {
        sample.set(radius * Math.cos(angle), y, radius * Math.sin(angle)).sub(center);
        const depth = sample.dot(normal);
        distance = Math.max(distance, depth + Math.abs(sample.dot(right)) / horizontal, depth + Math.abs(sample.dot(up)) / vertical);
      }
    }
  }
  ring(BOARD_RADIUS + 0.01, BOARD_BOTTOM, 0);
  for (const tier of layout.tiers) ring(tier.radius + 0.048, tier.y, tier.y + TIER_HEIGHT);
  ring(layout.top.radius, layout.surface, layout.surface + CANDLE_HEIGHT + 0.24);
  ring(layout.topperWidth / 2 + Math.abs(layout.topperZ) + 0.14, layout.topperY - layout.topperHeight / 2, layout.crown);
  return { center, distance: distance * 1.15 + 0.12 };
}
