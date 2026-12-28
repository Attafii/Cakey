import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { canonicalGiftPhoto } from './gift-photo';
import { canUseGiftPhoto } from './gift-validation';

const prefix = 'data:image/jpeg;base64,';
const dataUrl = (buffer: Buffer) => prefix + buffer.toString('base64');
const fixture = (width: number, height: number) => sharp({
  create: { width, height, channels: 3, background: '#b39885' }
});

describe('public gift photos', () => {
  it('decodes an accepted JPEG into a size-bounded canonical image', async () => {
    const input = dataUrl(await fixture(512, 300).jpeg().toBuffer());
    const output = await canonicalGiftPhoto(input);
    expect(output).not.toBeNull();
    const buffer = Buffer.from((output ?? '').slice(prefix.length), 'base64');
    expect(buffer.length).toBeLessThanOrEqual(150_000);
    const metadata = await sharp(buffer).metadata();
    expect(metadata).toMatchObject({ width: 512, height: 300, format: 'jpeg' });
    expect(metadata.exif).toBeUndefined();
  });

  it('bounds legacy dimensions and strips private metadata during local re-encoding', async () => {
    const legacy = dataUrl(await fixture(1024, 600).withMetadata({ orientation: 6 }).jpeg().toBuffer());
    expect(await canonicalGiftPhoto(legacy)).toBeNull();
    const output = await canonicalGiftPhoto(legacy, true);
    expect(output).not.toBeNull();
    const meta = await sharp(Buffer.from((output ?? '').slice(prefix.length), 'base64')).metadata();
    expect(meta.height).toBe(512);
    expect(meta.exif).toBeUndefined();
    expect(meta.orientation).toBeUndefined();
  });

  it('rejects a JPEG whose valid header and marker do not contain a complete scan', async () => {
    const jpeg = await fixture(512, 512).jpeg().toBuffer();
    const scan = jpeg.indexOf(Buffer.from([0xff, 0xda]));
    const truncated = Buffer.concat([jpeg.subarray(0, scan + 20), Buffer.from([0xff, 0xd9])]);
    expect(canUseGiftPhoto(dataUrl(truncated))).toBe(true);
    expect(await canonicalGiftPhoto(dataUrl(truncated))).toBeNull();
  });
});