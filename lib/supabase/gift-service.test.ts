import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CAKE_CONFIG } from '../cake-config';
import { previewGift, revealGift } from './gift-service';
import { canUseGiftPhoto, readGiftBody, validateGiftInput } from './gift-validation';

const schedule = '2026-12-28T12:00:00.000Z';
const at = Date.parse(schedule);
const gift = { scheduledFor: schedule, config: {
  ...DEFAULT_CAKE_CONFIG, cakeName: 'Private recipient', message: 'Private message',
  topperMode: 'photo' as const, topperImage: 'https://not-used.example/private.jpg'
} };

describe('scheduled gift privacy', () => {
  it('omits private fields before the scheduled time and rejects early reveal', () => {
    const before = previewGift(gift, at - 1);
    expect(Object.keys(before).sort()).toEqual(['scheduledFor', 'serverNow', 'state']);
    expect(before.state).toBe('scheduled');
    expect(revealGift(gift, at - 1)).toBeNull();
  });
  it('keeps the wish and photo secret in the regular preview at and after the exact boundary', () => {
    const ready = previewGift(gift, at);
    expect(ready.state).toBe('ready');
    expect(JSON.stringify(ready)).not.toMatch(/Private message|topperImage|private\.jpg/);
    expect(revealGift(gift, at)?.config.message).toBe('Private message');
    expect(revealGift(gift, at)?.config.topperImage).toBeNull();
  });
  it('rejects invalid schedules, overlong text, invalid colors and remote URLs', () => {
    for (const bad of [
      { config: { message: 'x'.repeat(241) } },
      { config: { layers: 1.4 } },
      { config: { cakeColor: 'red' } },
      { config: { topperMode: 'photo', topperImage: 'https://not-used.example/item.jpg' } },
      { config: { cakeName: 'Test' }, scheduledRevealAt: schedule },
      { config: { cakeName: 'Test' }, scheduledRevealAt: '2027-02-30T12:00:00.000Z' }
    ]) expect(() => validateGiftInput(bad, at)).toThrow();
    expect(canUseGiftPhoto('data:image/jpeg;base64,AAAA')).toBe(false);
    expect(validateGiftInput({ config: { cakeName: 'Test' }, scheduledRevealAt: schedule }, at - 1).scheduledFor).toBe(schedule);
  });
  it('preserves bounded scene, banner and celebration settings through preview and reveal without pre-schedule leaks', () => {
    const config = validateGiftInput({ config: { sceneStyle: 'fireworks', bannerScale: 1.5, celebrationFx: 'fireworks' } }, at).config;
    const custom = { config, scheduledFor: schedule };
    expect(Object.keys(previewGift(custom, at - 1)).sort()).toEqual(['scheduledFor','serverNow','state']);
    expect(previewGift(custom, at)).toMatchObject({ config: { sceneStyle:'fireworks', bannerScale:1.5, celebrationFx:'fireworks' } });
    expect(revealGift(custom, at)).toMatchObject({ config });
    const legacy = validateGiftInput({ config: { cakeName: 'Legacy' } }, at).config;
    expect(legacy).toMatchObject({ sceneStyle:'studio', bannerScale:1, celebrationFx:'confetti' });
    for (const settings of [{sceneStyle:'https://invalid.example'},{bannerScale:2},{bannerScale:0},{celebrationFx:'custom'}]) {
      expect(() => validateGiftInput({config:settings},at)).toThrow();
    }
  });
  it('rejects oversized streamed bodies, wrong mime and malformed JSON', async () => {
    const make = (body: string, contentType: string) => new Request('http://localhost/api/cakes', {
      method: 'POST', headers: { 'content-type': contentType }, body
    });
    await expect(readGiftBody(make('x'.repeat(211_000), 'application/json'))).rejects.toMatchObject({ status: 413 });
    await expect(readGiftBody(make('{}', 'text/plain'))).rejects.toMatchObject({ status: 415 });
    await expect(readGiftBody(make('{', 'application/json'))).rejects.toMatchObject({ status: 400 });
  });
  it('cancels a stalled upload at the overall body deadline', async () => {
    vi.useFakeTimers();
    try {
      const cancel = vi.fn();
      const request = new Request('http://localhost/api/cakes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: new ReadableStream({ cancel }),
        duplex: 'half'
      } as RequestInit & { duplex: 'half' });
      const rejected = expect(readGiftBody(request)).rejects.toMatchObject({ status: 408 });
      await vi.advanceTimersByTimeAsync(5000);
      await rejected;
      expect(cancel).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
});