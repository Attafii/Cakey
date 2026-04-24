import { beforeEach, describe, expect, it, vi } from 'vitest';

const missingSlugColumnError = {
  code: '42703',
  message: 'column cake_configs.slug does not exist'
};

vi.mock('./admin', () => ({
  getSupabaseAdmin: vi.fn()
}));

vi.mock('./scheduler', () => ({
  ensureCakeDeliveryScheduler: vi.fn()
}));

import { getSupabaseAdmin } from './admin';
import { fetchCakeConfig, saveCakeConfig } from './repository';

function createLegacySchemaClient() {
  const rows = new Map<string, {
    id: string;
    config: Record<string, unknown>;
    created_at: string;
    scheduled_for: string | null;
    released_at: string | null;
  }>();

  return {
    from() {
      let selectColumns = '';
      let eqColumn = '';
      let eqValue = '';
      let insertPayload: Record<string, unknown> | null = null;

      const builder = {
        select(columns: string) {
          selectColumns = columns;
          return builder;
        },
        eq(column: string, value: string) {
          eqColumn = column;
          eqValue = value;
          return builder;
        },
        maybeSingle: async () => {
          if (selectColumns.includes('slug') || eqColumn === 'slug') {
            return { data: null, error: missingSlugColumnError };
          }

          return rows.has(eqValue) ? { data: rows.get(eqValue), error: null } : { data: null, error: null };
        },
        insert(payload: Record<string, unknown>) {
          insertPayload = payload;
          return builder;
        },
        single: async () => {
          if (!insertPayload) {
            return { data: null, error: new Error('Missing insert payload') };
          }

          if ('slug' in insertPayload) {
            return { data: null, error: missingSlugColumnError };
          }

          const row = {
            id: String(insertPayload.id),
            config: insertPayload.config as Record<string, unknown>,
            created_at: '2026-04-24T00:00:00.000Z',
            scheduled_for: (insertPayload.scheduled_for as string | null) ?? null,
            released_at: (insertPayload.released_at as string | null) ?? null
          };

          rows.set(row.id, row);

          return { data: row, error: null };
        }
      };

      return builder;
    }
  };
}

describe('Supabase repository slug fallback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue('cake-id');
  });

  it('saves cake configs even when the live table does not have slug', async () => {
    const legacyClient = createLegacySchemaClient();
    vi.mocked(getSupabaseAdmin).mockReturnValue(legacyClient as never);

    const record = await saveCakeConfig(
      {
        cakeName: 'Happy Birthday',
        occasion: 'Birthday'
      },
      {
        shareSlug: 'party-night'
      }
    );

    expect(record.id).toBe('cake-id');
    expect(record.slug).toBe('cake-id');
  });

  it('loads legacy records by id without requiring slug', async () => {
    const legacyClient = createLegacySchemaClient();
    vi.mocked(getSupabaseAdmin).mockReturnValue(legacyClient as never);

    await saveCakeConfig({ cakeName: 'Happy Birthday', occasion: 'Birthday' });

    const record = await fetchCakeConfig('cake-id');

    expect(record).not.toBeNull();
    expect(record?.id).toBe('cake-id');
    expect(record?.slug).toBe('cake-id');
    expect(record?.config.cakeName).toBe('Happy Birthday');
  });
});