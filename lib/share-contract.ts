import type { CakeConfig } from './types';

export type GiftPreview =
  | { state: 'scheduled'; scheduledFor: string; serverNow: string }
  | { state: 'ready'; scheduledFor: string | null; serverNow: string; config: Omit<CakeConfig, 'message' | 'topperImage'> };

export type GiftReveal = {
  config: CakeConfig;
};

export const GIFT_RESPONSE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive'
};
