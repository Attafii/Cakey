import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CAKE_CONFIG } from '../cake-config';
import { getSupabaseAdmin } from './admin';
import { findGift, saveGift } from './repository';

vi.mock('./admin', () => ({ getSupabaseAdmin: vi.fn() }));

const fixture = () => {
  const rows: Record<string, unknown>[] = [{
    id: 'legacy-id', slug: 'legacy-party', config: DEFAULT_CAKE_CONFIG,
    share_token_hash: null, scheduled_for: null
  }];
  const from = () => {
    const matches: ((row: Record<string, unknown>) => boolean)[] = [];
    const builder = {
      select: () => builder,
      eq: (column: string, value: string) => { matches.push((row) => row[column] === value); return builder; },
      is: (column: string, value: null) => { matches.push((row) => row[column] === value); return builder; },
      maybeSingle: async () => ({ data: rows.find((row) => matches.every((match) => match(row))) ?? null, error: null }),
      insert: async (row: Record<string, unknown>) => { rows.push(row); return { error: null }; }
    };
    return builder;
  };
  return { from, rows };
};

describe('Cakey capabilities', () => {
  let client: ReturnType<typeof fixture>;
  beforeEach(() => {
    client = fixture();
    vi.mocked(getSupabaseAdmin).mockReturnValue(client as unknown as ReturnType<typeof getSupabaseAdmin>);
  });
  it('keeps legacy links without exposing new gifts by their internal identifiers', async () => {
    expect(await findGift('legacy-id')).not.toBeNull();
    expect(await findGift('legacy-party')).not.toBeNull();
    const first = await saveGift({ ...DEFAULT_CAKE_CONFIG, message: 'one' }, null);
    const second = await saveGift({ ...DEFAULT_CAKE_CONFIG, message: 'two' }, null);
    expect(first.key).toMatch(/^g_[A-Za-z0-9_-]{32}$/);
    expect(first.key).not.toBe(second.key);
    expect(JSON.stringify(client.rows)).not.toContain(first.key);
    expect((await findGift(first.key))?.config.message).toBe('one');
    expect((await findGift(second.key))?.config.message).toBe('two');
    expect(await findGift(String(client.rows[1].id))).toBeNull();
    expect(await findGift('no-match')).toBeNull();
  });
});