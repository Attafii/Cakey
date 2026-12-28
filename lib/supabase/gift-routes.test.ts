import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as create } from '../../app/api/cakes/route';
import { GET as read, POST as reveal } from '../../app/api/cakes/[id]/route';
import { GET as retired } from '../../app/api/cakes/process-due/route';
import { DEFAULT_CAKE_CONFIG } from '../cake-config';
import { checkGiftLimit } from './gift-limits';
import { findGift, saveGift } from './repository';

vi.mock('./repository', () => ({
  findGift: vi.fn(), saveGift: vi.fn(), isGiftKey: (key: string) => /^[a-zA-Z0-9_-]{1,96}$/.test(key)
}));
vi.mock('./gift-limits', () => ({ checkGiftLimit: vi.fn() }));
const createRequest = (config: object) => new Request('https://fixture.invalid/api/cakes', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ config })
});

describe('private Cakey HTTP routes', () => {
  const req = new Request('https://fixture.invalid/api/cakes/one');
  const ctx = { params: Promise.resolve({ id: 'one' }) };
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(checkGiftLimit).mockResolvedValue('allow');
  });

  it('returns no internals, names, or config after creation', async () => {
    vi.mocked(saveGift).mockResolvedValue({ key: 'g_test', scheduledFor: null });
    const response = await create(createRequest({ cakeName: 'private-name' }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: 'g_test', shareUrl: '/g_test', scheduledFor: null });
    expect(response.headers.get('cache-control')).toContain('no-store');
  });

  it('fails closed with no DB write or read for missing or exceeded quotas', async () => {
    vi.mocked(checkGiftLimit).mockResolvedValueOnce('unavailable').mockResolvedValueOnce('limited');
    expect((await create(createRequest({ cakeName: 'private' }))).status).toBe(503);
    expect((await read(req, ctx)).status).toBe(429);
    expect(findGift).not.toHaveBeenCalled();
    expect(saveGift).not.toHaveBeenCalled();
  });

  it('returns only schedule metadata before the server unlock, on both endpoints', async () => {
    vi.mocked(findGift).mockResolvedValue({ config: { ...DEFAULT_CAKE_CONFIG, cakeName: 'fixture name', message: 'fixture wish' }, scheduledFor: '2050-01-01T00:00:00Z' });
    for (const [action, code] of [[read, 200], [reveal, 423]] as const) {
      const response = await action(req, ctx);
      expect(response.status).toBe(code);
      expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow, noarchive');
      expect(await response.text()).not.toMatch(/fixture name|fixture wish|topperImage/);
    }
  });

  it('retires the state-changing cron API for anonymous and all other calls', () => {
    expect(retired().status).toBe(410);
  });
});