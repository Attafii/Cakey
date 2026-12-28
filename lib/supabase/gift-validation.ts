import { CAKE_AVATARS, normalizeCakeConfig } from '../cake-config';
import type { CakeConfig } from '../types';

const MAX_BODY = 210_000;
const MAX_NEW_JPEG_BYTES = 150_000;
const MAX_LEGACY_JPEG_BYTES = 2_000_000;
const MAX_FUTURE_MS = 366 * 86_400_000;
const JPEG_PREFIX = 'data:image/jpeg;base64,';

export function isCakeColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

export function canUseGiftPhoto(value: unknown, legacy = false): value is string {
  if (typeof value !== 'string' || !value.startsWith(JPEG_PREFIX)) return false;
  const maxBytes = legacy ? MAX_LEGACY_JPEG_BYTES : MAX_NEW_JPEG_BYTES;
  const maxDimension = legacy ? 1024 : 512;
  const encoded = value.slice(JPEG_PREFIX.length);
  if (encoded.length > Math.ceil(maxBytes / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false;
  const bytes = Buffer.from(encoded, 'base64');
  if (bytes.length < 32 || bytes.length > maxBytes || bytes.toString('base64') !== encoded) return false;
  if (bytes.readUInt16BE(0) !== 0xffd8 || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) return false;
  let offset = 2;
  let frameFound = false;
  while (offset + 4 <= bytes.length - 2) {
    if (bytes[offset++] !== 0xff) return false;
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (offset + 2 > bytes.length - 2) return false;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length - 2) return false;
    if (marker === 0xda) return frameFound && length >= 8 && offset + length < bytes.length - 2;
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (frameFound || length < 11 || bytes[offset + 2] !== 8) return false;
      const height = bytes.readUInt16BE(offset + 3);
      const width = bytes.readUInt16BE(offset + 5);
      const components = bytes[offset + 7];
      if (!width || !height || width > maxDimension || height > maxDimension || ![1, 3].includes(components) || length !== 8 + 3 * components) return false;
      frameFound = true;
    }
    // A new Studio photo is re-encoded in the browser as JPEG without private EXIF/IPTC or comments.
    if (!legacy && (marker === 0xe1 || marker === 0xed || marker === 0xfe)) return false;
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) return false;
    offset += length;
  }
  return false;
}

export class GiftInputError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

export async function readGiftBody(request: Request): Promise<unknown> {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new GiftInputError('Send JSON to publish a gift.', 415);
  }
  const declaredSize = request.headers.get('content-length');
  if (declaredSize !== null && (!/^\d+$/.test(declaredSize) || Number(declaredSize) > MAX_BODY)) {
    throw new GiftInputError('Gift is too large. Use a smaller photo.', 413);
  }
  const reader = request.body?.getReader();
  if (!reader) throw new GiftInputError('Missing gift.');
  let total = 0;
  let body = '';
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let timer: ReturnType<typeof setTimeout> | null = null;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new GiftInputError('Gift upload took too long. Please try again.', 408));
      void reader.cancel().catch(() => undefined);
    }, 5000);
  });
  try {
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), deadline]);
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY) {
        void reader.cancel().catch(() => undefined);
        throw new GiftInputError('Gift is too large. Use a smaller photo.', 413);
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (error) {
    if (error instanceof GiftInputError) throw error;
    throw new GiftInputError('Invalid gift JSON.');
  } finally {
    if (timer !== null) clearTimeout(timer);
    reader.releaseLock();
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

const fieldChecks: Record<string, (value: unknown) => boolean> = {
  sceneStyle: (v) => v === 'studio' || v === 'horizon' || v === 'starlight' || v === 'confetti' || v === 'fireworks',
  bannerScale: (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0.8 && v <= 1.5,
  celebrationFx: (v) => v === 'none' || v === 'confetti' || v === 'fireworks',
  layers: (v) => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 8,
  candles: (v) => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 12,
  frostingColor: isCakeColor,
  cakeColor: isCakeColor,
  metalness: (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1,
  roughness: (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1,
  cakeName: (v) => typeof v === 'string' && v.length <= 32,
  cakeText: (v) => typeof v === 'string' && v.length <= 72,
  message: (v) => typeof v === 'string' && v.length <= 240,
  themeId: (v) => v === null || (typeof v === 'string' && /^[a-z0-9-]{1,32}$/.test(v)),
  occasion: (v) => typeof v === 'string' && v.length <= 28,
  age: (v) => typeof v === 'string' && v.length <= 12,
  topperMode: (v) => v === 'text' || v === 'avatar' || v === 'photo',
  topperAvatar: (v) => CAKE_AVATARS.some((entry) => entry.id === v),
  garnish: (v) => v === 'auto' || v === 'pearls' || v === 'berries' || v === 'minimal',
  topperImage: (v) => v === null || canUseGiftPhoto(v)
};

export function validateGiftInput(value: unknown, now = Date.now()): { config: CakeConfig; scheduledFor: string | null } {
  if (!object(value) || Object.keys(value).some((key) => !['config', 'shareSlug', 'scheduledRevealAt'].includes(key)) ||
      !object(value.config) || Object.keys(value.config).length === 0) {
    throw new GiftInputError('Invalid gift details.');
  }
  const input = value.config;
  for (const [key, entry] of Object.entries(input)) {
    if (!Object.prototype.hasOwnProperty.call(fieldChecks, key) || !fieldChecks[key](entry)) {
      throw new GiftInputError('Check the cake settings and use a supported photo.');
    }
  }
  if (input.topperMode === 'photo' && !input.topperImage) throw new GiftInputError('Choose a JPEG photo or change the topper style.');
  const config = normalizeCakeConfig(input);
  if (config.topperMode !== 'photo') config.topperImage = null;
  if (value.shareSlug !== undefined && (typeof value.shareSlug !== 'string' || value.shareSlug.length > 64)) {
    throw new GiftInputError('Invalid gift details.');
  }
  const scheduled = value.scheduledRevealAt;
  if (scheduled === undefined || scheduled === null) return { config, scheduledFor: null };
  if (typeof scheduled !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(scheduled)) {
    throw new GiftInputError('Choose a valid reveal time.');
  }
  const time = Date.parse(scheduled);
  const expected = scheduled.includes('.') ? scheduled : scheduled.replace('Z', '.000Z');
  if (!Number.isFinite(time) || new Date(time).toISOString() !== expected || time <= now || time > now + MAX_FUTURE_MS) {
    throw new GiftInputError('Choose a reveal time in the future, within one year.');
  }
  return { config, scheduledFor: new Date(time).toISOString() };
}