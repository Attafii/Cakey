export type CakeConfig = {
  layers: number;
  candles: number;
  frostingColor: string;
  metalness: number;
  roughness: number;
  message: string;
};

export type CakeRecord = {
  id: string;
  config: CakeConfig;
  created_at: string;
};

export type ShareLink = {
  id: string;
  shareUrl: string;
};