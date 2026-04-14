import type { CakeConfig } from '@/lib/types';

export const CAKE_FROSTING_PALETTE = ['#f6b1c7', '#f7d8b5', '#8edbcc', '#c3c5ff', '#f0d77c', '#d8f4ff'] as const;

export const DEFAULT_CAKE_CONFIG: CakeConfig = {
  layers: 4,
  candles: 4,
  frostingColor: CAKE_FROSTING_PALETTE[0],
  metalness: 0.18,
  roughness: 0.42,
  message: 'Make a wish, then blow the candles to reveal it.'
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function normalizeCakeConfig(config: Partial<CakeConfig> = {}): CakeConfig {
  const metalness = typeof config.metalness === 'number' ? config.metalness : DEFAULT_CAKE_CONFIG.metalness;
  const roughness = typeof config.roughness === 'number' ? config.roughness : DEFAULT_CAKE_CONFIG.roughness;

  return {
    layers: clamp(Math.round(config.layers ?? DEFAULT_CAKE_CONFIG.layers), 1, 8),
    candles: clamp(Math.round(config.candles ?? DEFAULT_CAKE_CONFIG.candles), 1, 12),
    frostingColor: typeof config.frostingColor === 'string' && config.frostingColor.trim() ? config.frostingColor : DEFAULT_CAKE_CONFIG.frostingColor,
    metalness: clamp(metalness, 0, 1),
    roughness: clamp(roughness, 0, 1),
    message: (config.message ?? DEFAULT_CAKE_CONFIG.message).slice(0, 240)
  };
}