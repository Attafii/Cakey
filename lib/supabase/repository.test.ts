import { beforeEach, describe, expect, it, vi } from 'vitest';

type MissingColumn = 'slug' | 'released_at';

const missingColumnErrors: Record<MissingColumn, { code: string; message: string }> = {
  slug: {
    code: '42703',
    message: 'column cake_configs.slug does not exist'
  },
  released_at: {
    code: '42703',
    message: 'column cake_configs.released_at does not exist'
  }
};

vi.mock('./admin', () => ({
  getSupabaseAdmin: vi.fn()
}));

vi.mock('./scheduler', () => ({
  ensureCakeDeliveryScheduler: vi.fn()
}));

import { getSupabaseAdmin } from './admin';
import { fetchCakeConfig, saveCakeConfig } from './repository';

function createSchemaClient(missingColumns: MissingColumn[] = []) {
  const rows = new Map<string, {
    id: string;
    slug?: string;
    config: Record<string, unknown>;
    created_at: string;
    scheduled_for: string | null;
    released_at: string | null;
  }>();

  const hasMissingColumn = (column: MissingColumn) => missingColumns.includes(column);

  return {
    from() {
      let selectColumns = '';
      let eqColumn = '';
      let eqValue = '';
      let insertPayload: Record<string, unknown> | null = null;

      const buildMissingError = (column: MissingColumn) => missingColumnErrors[column];
      const getMissingColumnFromSelect = () => missingColumns.find((column) => selectColumns.includes(column) || eqColumn === column) ?? null;
      const getMissingColumnFromInsert = () => missingColumns.find((column) => column in (insertPayload ?? {})) ?? null;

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
          const missingColumn = getMissingColumnFromSelect();

          if (missingColumn) {
            return { data: null, error: buildMissingError(missingColumn) };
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

          const missingColumn = getMissingColumnFromInsert();

          if (missingColumn) {
            return { data: null, error: buildMissingError(missingColumn) };
          }

          const row = {
            id: String(insertPayload.id),
            slug: typeof insertPayload.slug === 'string' ? insertPayload.slug : undefined,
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
    const legacyClient = createSchemaClient(['slug']);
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

  it('saves and loads cake configs even when released_at is missing from the schema cache', async () => {
    const legacyClient = createSchemaClient(['released_at']);
    vi.mocked(getSupabaseAdmin).mockReturnValue(legacyClient as never);

    const record = await saveCakeConfig(
      {
        cakeName: 'Happy Birthday',
        occasion: 'Birthday'
      },
      {
        shareSlug: 'party-night',
        scheduledRevealAt: new Date(Date.now() + 60 * 60 * 1000).toISOString()
      }
    );

    expect(record.id).toBe('cake-id');
    expect(record.slug).toBe('party-night');
    expect(record.released_at).toBeNull();

    const fetched = await fetchCakeConfig('cake-id');

    expect(fetched).not.toBeNull();
    expect(fetched?.id).toBe('cake-id');
    expect(fetched?.slug).toBe('party-night');
    expect(fetched?.released_at).toBeNull();
  });

  it('loads legacy records by id without requiring slug', async () => {
    const legacyClient = createSchemaClient(['slug']);
    vi.mocked(getSupabaseAdmin).mockReturnValue(legacyClient as never);

    await saveCakeConfig({ cakeName: 'Happy Birthday', occasion: 'Birthday' });

    const record = await fetchCakeConfig('cake-id');

    expect(record).not.toBeNull();
    expect(record?.id).toBe('cake-id');
    expect(record?.slug).toBe('cake-id');
    expect(record?.config.cakeName).toBe('Happy Birthday');
  });
});