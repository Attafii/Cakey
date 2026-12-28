import type { CakeConfig, CakePreset } from './types';

export const CAKE_FROSTING_PALETTE = ['#f7f4ef', '#f6b1c7', '#f7d8b5', '#8edbcc', '#c3c5ff', '#f0d77c', '#d8f4ff'] as const;
export const CAKE_BODY_PALETTE = ['#f58bc8', '#d67ad5', '#8ecaf0', '#8edbcc', '#f0b35e', '#c18a64', '#a7d8b6'] as const;

export const CAKE_AVATARS = [
  { id: 'spark', label: 'Spark', glyph: '✦', accent: '#ffd166' },
  { id: 'heart', label: 'Heart', glyph: '♥', accent: '#f58bc8' },
  { id: 'star', label: 'Star', glyph: '★', accent: '#fff3cf' },
  { id: 'moon', label: 'Moon', glyph: '☾', accent: '#8ecaf0' },
  { id: 'flower', label: 'Flower', glyph: '✿', accent: '#f6b1c7' },
  { id: 'balloon', label: 'Balloon', glyph: '◌', accent: '#c3c5ff' },
  { id: 'sun', label: 'Sun', glyph: '☀', accent: '#f0d77c' },
  { id: 'cloud', label: 'Cloud', glyph: '☁', accent: '#8edbcc' }
] as const;

export const CAKE_PRESETS: CakePreset[] = [
  {
    id: 'birthday',
    title: 'Birthday Glow',
    description: 'High-energy pinks and a candlelit topper for classic birthday wishes.',
    category: 'core',
    accent: '#f58bc8',
    config: {
      themeId: 'birthday',
      cakeName: 'Happy Birthday',
      cakeText: 'A bright little celebration for your day.',
      message: 'Make a wish, then blow the candles to unlock it.',
      occasion: 'Birthday',
      age: '21',
      topperMode: 'avatar',
      topperAvatar: 'balloon',
      frostingColor: '#f7f4ef',
      cakeColor: '#f58bc8',
      layers: 4,
      candles: 4
    }
  },
  {
    id: 'anniversary',
    title: 'Anniversary Gold',
    description: 'Warm ivory, soft blush, and a romantic plaque with a polished finish.',
    category: 'core',
    accent: '#f0d77c',
    config: {
      themeId: 'anniversary',
      cakeName: 'Anniversary',
      cakeText: 'A toast to another beautiful year together.',
      message: 'The sweetest stories deserve a softer glow.',
      occasion: 'Anniversary',
      age: '',
      topperMode: 'avatar',
      topperAvatar: 'heart',
      frostingColor: '#fff7ef',
      cakeColor: '#c18a64',
      layers: 3,
      candles: 2
    }
  },
  {
    id: 'graduation',
    title: 'Graduation Night',
    description: 'Editorial navy, starlight accents, and a celebratory badge for the milestone.',
    category: 'core',
    accent: '#8ecaf0',
    config: {
      themeId: 'graduation',
      cakeName: 'Congrats, Grad',
      cakeText: 'You made it with style.',
      message: 'Here’s to the next chapter and the one after that.',
      occasion: 'Graduation',
      age: '2026',
      topperMode: 'avatar',
      topperAvatar: 'star',
      frostingColor: '#e9f2ff',
      cakeColor: '#5f7ad8',
      layers: 4,
      candles: 3
    }
  },
  {
    id: 'baby-shower',
    title: 'Baby Shower Cloud',
    description: 'Light frosting, gentle sky tones, and a calm topper for soft celebrations.',
    category: 'core',
    accent: '#8edbcc',
    config: {
      themeId: 'baby-shower',
      cakeName: 'Welcome Baby',
      cakeText: 'A little bundle of joy is on the way.',
      message: 'Wishing you a sweet and glowing arrival.',
      occasion: 'Baby Shower',
      age: '',
      topperMode: 'avatar',
      topperAvatar: 'cloud',
      frostingColor: '#f7f4ef',
      cakeColor: '#8edbcc',
      layers: 3,
      candles: 2
    }
  },
  {
    id: 'spring-bloom',
    title: 'Spring Bloom',
    description: 'Fresh florals with airy pastel frosting and a soft avatar badge.',
    category: 'seasonal',
    accent: '#b8e5c8',
    config: {
      themeId: 'spring-bloom',
      cakeName: 'Spring Wishes',
      cakeText: 'Fresh start, bright light.',
      message: 'A seasonal reset wrapped in a cake.',
      occasion: 'Spring',
      age: '',
      topperMode: 'avatar',
      topperAvatar: 'flower',
      frostingColor: '#fff9f3',
      cakeColor: '#8edbcc',
      layers: 3,
      candles: 3
    }
  },
  {
    id: 'summer-spark',
    title: 'Summer Spark',
    description: 'Vibrant citrus energy with a bright, sunlit glow.',
    category: 'seasonal',
    accent: '#ffd166',
    config: {
      themeId: 'summer-spark',
      cakeName: 'Summer Shine',
      cakeText: 'Warm days and easy joy.',
      message: 'A sunlit cake for the brightest months.',
      occasion: 'Summer',
      age: '',
      topperMode: 'avatar',
      topperAvatar: 'sun',
      frostingColor: '#fff7d8',
      cakeColor: '#f0b35e',
      layers: 3,
      candles: 4
    }
  },
  {
    id: 'autumn-toast',
    title: 'Autumn Toast',
    description: 'Caramel, spice, and dusk-toned frosting for cozy celebrations.',
    category: 'seasonal',
    accent: '#d67ad5',
    config: {
      themeId: 'autumn-toast',
      cakeName: 'Autumn Cheers',
      cakeText: 'Soft lights, slow evenings.',
      message: 'A layered toast to the cozy season.',
      occasion: 'Autumn',
      age: '',
      topperMode: 'avatar',
      topperAvatar: 'moon',
      frostingColor: '#f7e4d6',
      cakeColor: '#c18a64',
      layers: 4,
      candles: 3
    }
  },
  {
    id: 'winter-sparkle',
    title: 'Winter Sparkle',
    description: 'Ice-blue highlights, glassy reflections, and a crisp festive mood.',
    category: 'seasonal',
    accent: '#c3c5ff',
    config: {
      themeId: 'winter-sparkle',
      cakeName: 'Winter Glow',
      cakeText: 'Bright wishes for colder nights.',
      message: 'A clean, luminous finish for the season.',
      occasion: 'Winter',
      age: '',
      topperMode: 'avatar',
      topperAvatar: 'spark',
      frostingColor: '#eef7ff',
      cakeColor: '#8ecaf0',
      layers: 4,
      candles: 4
    }
  }
] as const;

export const DEFAULT_CAKE_CONFIG: CakeConfig = {
  layers: 4,
  candles: 4,
  frostingColor: CAKE_FROSTING_PALETTE[0],
  cakeColor: CAKE_BODY_PALETTE[0],
  metalness: 0.18,
  roughness: 0.42,
  cakeName: 'Happy Birthday',
  cakeText: 'Wishing you the sweetest day.',
  message: 'Make a wish, then blow the candles to reveal it.',
  themeId: 'birthday',
  occasion: 'Birthday',
  age: '',
  topperMode: 'avatar',
  topperAvatar: 'spark',
  topperImage: null
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeText(value: unknown, fallback: string, maxLength: number) {
  return typeof value === 'string' ? value.slice(0, maxLength) : fallback;
}

function isTopperMode(value: unknown): value is CakeConfig['topperMode'] {
  return value === 'text' || value === 'avatar' || value === 'photo';
}

function isAvatarId(value: unknown): value is CakeConfig['topperAvatar'] {
  return CAKE_AVATARS.some((avatar) => avatar.id === value);
}

function finiteNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function normalizeCakeConfig(config: Partial<CakeConfig> = {}): CakeConfig {
  const metalness = finiteNumber(config.metalness, DEFAULT_CAKE_CONFIG.metalness);
  const roughness = finiteNumber(config.roughness, DEFAULT_CAKE_CONFIG.roughness);

  return {
    sceneStyle: config.sceneStyle === 'horizon' || config.sceneStyle === 'starlight' || config.sceneStyle === 'confetti' || config.sceneStyle === 'fireworks' ? config.sceneStyle : 'studio',
    bannerScale: clamp(finiteNumber(config.bannerScale, 1), 0.8, 1.5),
    celebrationFx: config.celebrationFx === 'none' || config.celebrationFx === 'fireworks' ? config.celebrationFx : 'confetti',
    layers: clamp(Math.round(finiteNumber(config.layers, DEFAULT_CAKE_CONFIG.layers)), 1, 8),
    ...(config.garnish === 'pearls' || config.garnish === 'berries' || config.garnish === 'minimal' ? { garnish: config.garnish } : {}),
    candles: clamp(Math.round(finiteNumber(config.candles, DEFAULT_CAKE_CONFIG.candles)), 1, 12),
    frostingColor: typeof config.frostingColor === 'string' && config.frostingColor.trim() ? config.frostingColor : DEFAULT_CAKE_CONFIG.frostingColor,
    cakeColor: typeof config.cakeColor === 'string' && config.cakeColor.trim() ? config.cakeColor : DEFAULT_CAKE_CONFIG.cakeColor,
    metalness: clamp(metalness, 0, 1),
    roughness: clamp(roughness, 0, 1),
    cakeName: normalizeText(config.cakeName, DEFAULT_CAKE_CONFIG.cakeName, 32),
    cakeText: normalizeText(config.cakeText, DEFAULT_CAKE_CONFIG.cakeText, 72),
    message: normalizeText(config.message, DEFAULT_CAKE_CONFIG.message, 240),
    themeId: typeof config.themeId === 'string' && config.themeId.trim() ? config.themeId.slice(0, 32) : DEFAULT_CAKE_CONFIG.themeId,
    occasion: normalizeText(config.occasion, DEFAULT_CAKE_CONFIG.occasion, 28),
    age: normalizeText(config.age, DEFAULT_CAKE_CONFIG.age, 12),
    topperMode: isTopperMode(config.topperMode) ? config.topperMode : DEFAULT_CAKE_CONFIG.topperMode,
    topperAvatar: isAvatarId(config.topperAvatar) ? config.topperAvatar : DEFAULT_CAKE_CONFIG.topperAvatar,
    topperImage: typeof config.topperImage === 'string' && config.topperImage.trim() ? config.topperImage : null
  };
}