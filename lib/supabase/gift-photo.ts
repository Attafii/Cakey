import sharp from 'sharp';
import { canUseGiftPhoto } from './gift-validation';

const JPEG_PREFIX = 'data:image/jpeg;base64,';
const MAX_OUTPUT = 150_000;

export async function canonicalGiftPhoto(value: unknown, legacy = false): Promise<string | null> {
  if (!canUseGiftPhoto(value, legacy)) return null;
  const bytes = Buffer.from(value.slice(JPEG_PREFIX.length), 'base64');
  for (const [size, quality] of [[512, 84], [448, 72]] as const) {
    try {
      const photo = await sharp(bytes, {
        failOn: 'warning',
        limitInputPixels: legacy ? 1024 * 1024 : 512 * 512
      })
        .rotate()
        .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
        .toColourspace('srgb')
        .jpeg({ quality, progressive: false })
        .toBuffer();
      if (photo.length <= MAX_OUTPUT) return JPEG_PREFIX + photo.toString('base64');
    } catch {
      return null;
    }
  }
  return null;
}