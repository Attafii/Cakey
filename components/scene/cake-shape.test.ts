import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BOARD_BOTTOM, BOARD_RADIUS, CANDLE_HEIGHT, TOPPER_HEIGHT, TIER_HEIGHT, createIcing, createRosette, fitCakeDistance, getCakeLayout } from './cake-shape';
import { getLocalTopperPhoto } from '../../lib/topper-photo';
import { normalizeCakeConfig } from '../../lib/cake-config';

const polar = new THREE.Vector3(.04,.19,1).normalize();
const arrangements = [1, 4, 8];
const viewports = [[288, 480], [320, 672], [560, 820], [1200, 600]];

describe('cake geometry', () => {
  it.each(arrangements)('stacks %i tiers directly on a board', (layers) => {
    const layout = getCakeLayout(layers);
    expect(layout.tiers).toHaveLength(layers);
    expect(layout.tiers[0].y).toBe(0);
    for (let i = 1; i < layers; i++) {
      expect(layout.tiers[i].y - layout.tiers[i - 1].y).toBeCloseTo(TIER_HEIGHT);
      expect(layout.tiers[i].radius).toBeLessThan(layout.tiers[i - 1].radius);
    }
    expect(layout.topperWidth).toBeLessThanOrEqual(2.42);
    expect(layout.topperY - TOPPER_HEIGHT / 2).toBeGreaterThan(layout.surface);
  });

  it.each(arrangements.flatMap((layers) => viewports.map(([width, height]) => [layers,width,height])))(
    'keeps a %i-tier cake inside the initial %i × %i camera',
    (layers, width, height) => {
      const layout = getCakeLayout(layers);
      const view = fitCakeDistance(layers, width / height, 35, polar);
      const camera = new THREE.PerspectiveCamera(35, width / height, .1, 100);
      camera.position.copy(view.center).addScaledVector(polar, view.distance);
      camera.lookAt(view.center);
      camera.updateMatrixWorld();
      let extent = 0;
      function measureRing(r: number, y: number) {
        for (let i = 0; i < 72; i++) {
          const a = i / 72 * Math.PI * 2;
          const point = new THREE.Vector3(Math.cos(a)*r, y, Math.sin(a)*r).project(camera);
          extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y));
        }
      }
      for (const tier of layout.tiers) {
        measureRing(tier.radius + .05, tier.y);
        measureRing(tier.radius + .05, tier.y + TIER_HEIGHT);
      }
      measureRing(BOARD_RADIUS + .01, BOARD_BOTTOM);
      measureRing(layout.top.radius * .64, layout.surface + CANDLE_HEIGHT + .227);
      measureRing(layout.topperWidth / 2 + Math.abs(layout.topperZ), layout.crown - .13);
      expect(extent).toBeLessThan(.91);
    });

  it.each([1, 4, 8])('fits a %i-layer cake with 150% banner on a narrow screen', (layers) => {
    const layout = getCakeLayout(layers, 1.5);
    expect(layout.topperWidth).toBeCloseTo(getCakeLayout(layers).topperWidth * 1.5);
    expect(layout.topperHeight).toBeCloseTo(TOPPER_HEIGHT * 1.5);
    expect(layout.topperY - layout.topperHeight / 2).toBeGreaterThan(layout.surface);
    const aspect = 280 / 480;
    const fitted = fitCakeDistance(layers, aspect, 35, polar, 1.5);
    const camera = new THREE.PerspectiveCamera(35, aspect, .1, 100);
    camera.position.copy(fitted.center).addScaledVector(polar, fitted.distance);
    camera.lookAt(fitted.center);
    camera.updateMatrixWorld();
    for (const x of [-1,1]) for (const y of [-1,1]) {
      const corner = new THREE.Vector3(layout.topperWidth / 2 * x, layout.topperY + layout.topperHeight / 2 * y, layout.topperZ).project(camera);
      expect(Math.max(Math.abs(corner.x),Math.abs(corner.y))).toBeLessThan(.95);
    }
  });

  it('builds finite compact geometry with outward normals and drips attached to their cap', () => {
    const icing = createIcing(2.08, 1);
    const rosette = createRosette();
    icing.computeBoundingBox();
    expect(icing.boundingBox?.min.y).toBeGreaterThan(0.20);
    expect(icing.boundingBox?.min.y).toBeLessThan(.42);
    expect(icing.boundingBox?.max.y).toBeCloseTo(.602, 3);
    expect(icing.getIndex()?.count).toBeLessThan(4200);
    expect(rosette.getIndex()?.count).toBeLessThan(800);
    for (const mesh of [icing, rosette]) {
      const p = mesh.getAttribute('position');
      const n = mesh.getAttribute('normal');
      expect(Array.from(p.array).every(Number.isFinite)).toBe(true);
      expect(n.getX(54) * p.getX(54) + n.getZ(54) * p.getZ(54)).toBeGreaterThan(0);
      mesh.dispose();
    }
  });
});

describe('safe personalization', () => {
  it('allows local JPEGs only, not externally hosted photos or SVG', () => {
    expect(getLocalTopperPhoto('data:image/jpeg;base64,/9j/AAAA')).not.toBeNull();
    expect(getLocalTopperPhoto('https://example.com/tracker.jpg')).toBeNull();
    expect(getLocalTopperPhoto('data:image/svg+xml;base64,AAAA')).toBeNull();
    expect(getLocalTopperPhoto('data:image/jpeg;base64,/9j/' + 'b'.repeat(2_000_000))).toBeNull();
  });
  it('defaults malformed dimensions and material settings safely', () => {
    const config = normalizeCakeConfig({ layers: Number.NaN, candles: Infinity, metalness: -Infinity, roughness: Number.NaN });
    expect(config.layers).toBe(4);
    expect(config.candles).toBe(4);
    expect(config.metalness).toBe(0.18);
    expect(config.roughness).toBe(0.42);
  });
  it('round-trips explicit garnish and preserves preset defaults for old payloads', () => {
    expect(normalizeCakeConfig({ garnish: 'berries' }).garnish).toBe('berries');
    expect(normalizeCakeConfig({}).garnish).toBeUndefined();
  });
});
