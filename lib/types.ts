export type CakeConfig = {
  layers: number;
  candles: number;
  frostingColor: string;
  cakeColor: string;
  metalness: number;
  roughness: number;
  cakeName: string;
  cakeText: string;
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