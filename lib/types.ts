export type CakeConfig = {
  layers: number;
  sceneStyle?: 'studio' | 'horizon' | 'starlight' | 'confetti' | 'fireworks';
  bannerScale?: number;
  celebrationFx?: 'none' | 'confetti' | 'fireworks';
  garnish?: 'auto' | 'pearls' | 'berries' | 'minimal';
  candles: number;
  frostingColor: string;
  cakeColor: string;
  metalness: number;
  roughness: number;
  cakeName: string;
  cakeText: string;
  message: string;
  themeId: string | null;
  occasion: string;
  age: string;
  topperMode: 'text' | 'avatar' | 'photo';
  topperAvatar: 'spark' | 'heart' | 'star' | 'moon' | 'flower' | 'balloon' | 'sun' | 'cloud';
  topperImage: string | null;
};

export type CakePreset = {
  id: string;
  title: string;
  description: string;
  category: 'core' | 'seasonal';
  accent: string;
  config: Partial<CakeConfig>;
};

export type SavedCakeDraft = {
  id: string;
  name: string;
  savedAt: string;
  config: CakeConfig;
  sourcePresetId: string | null;
};

export type CakePublishOptions = {
  shareSlug?: string;
  scheduledRevealAt?: string | null;
};

export type CakeRecord = {
  id: string;
  slug: string;
  config: CakeConfig;
  created_at: string;
  scheduled_for: string | null;
  released_at: string | null;
};

export type ShareLink = {
  id: string;
  shareUrl: string;
};