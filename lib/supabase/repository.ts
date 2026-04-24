import { normalizeCakeConfig } from '../cake-config';
import { buildSlugSeed, slugifyText } from '../slug';
import { getSupabaseAdmin } from './admin';
import { ensureCakeDeliveryScheduler } from './scheduler';
import type { CakeConfig, CakePublishOptions, CakeRecord } from '../types';

const TABLE_NAME = 'cake_configs';
const CAKE_RECORD_SELECT = 'id, slug, config, created_at, scheduled_for, released_at';
const CAKE_RECORD_SELECT_WITHOUT_SLUG = 'id, config, created_at, scheduled_for, released_at';
const MISSING_COLUMN_ERROR_CODE = '42703';
const MISSING_COLUMN_PATTERN = /column\s+([^.]+)\.([a-z0-9_]+)\s+does not exist/i;

type CakeRecordRow = {
  id: string;
  slug?: string | null;
  config: CakeConfig;
  created_at: string;
  scheduled_for?: string | null;
  released_at?: string | null;
};

ensureCakeDeliveryScheduler();

function isMissingColumnError(error: unknown, columnName?: string) {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const candidate = error as {
    code?: string;
    message?: string;
    details?: string;
    hint?: string;
  };

  const message = [candidate.message, candidate.details, candidate.hint].filter((part): part is string => typeof part === 'string' && part.trim().length > 0).join(' ');

  if (!message) {
    return false;
  }

  if (candidate.code && candidate.code !== MISSING_COLUMN_ERROR_CODE) {
    return false;
  }

  const match = message.match(MISSING_COLUMN_PATTERN);

  if (!match) {
    return false;
  }

  if (!columnName) {
    return true;
  }

  return match[2].toLowerCase() === columnName.toLowerCase();
}

async function resolveUniqueSlug(baseValue: string) {
  const supabase = getSupabaseAdmin();
  const seed = slugifyText(baseValue, 'cakey');

  let candidate = seed;
  let suffix = 2;

  while (true) {
    const { data, error } = await supabase.from(TABLE_NAME).select('id').eq('slug', candidate).maybeSingle();

    if (error) {
      if (isMissingColumnError(error, 'slug')) {
        return null;
      }

      throw new Error(error.message);
    }

    if (!data) {
      return candidate;
    }

    candidate = `${seed}-${suffix}`;
    suffix += 1;
  }
}

function toCakeRecord(row: CakeRecordRow, fallbackSlug: string): CakeRecord {
  if (!row.id || !row.config || !row.created_at) {
    throw new Error('Unable to parse cake config record.');
  }

  return {
    id: row.id,
    slug: row.slug ?? fallbackSlug,
    config: row.config,
    created_at: row.created_at,
    scheduled_for: row.scheduled_for ?? null,
    released_at: row.released_at ?? null
  };
}

async function fetchCakeConfigByColumn(column: 'id' | 'slug', value: string): Promise<CakeRecord | null> {
  const supabase = getSupabaseAdmin();

  const fetchWithColumns = async (selectColumns: string) =>
    supabase
      .from(TABLE_NAME)
      .select(selectColumns)
      .eq(column, value)
      .maybeSingle();

  const { data, error } = await fetchWithColumns(CAKE_RECORD_SELECT);

  if (error) {
    if (isMissingColumnError(error, 'slug')) {
      if (column === 'slug') {
        return null;
      }

      const fallback = await fetchWithColumns(CAKE_RECORD_SELECT_WITHOUT_SLUG);

      if (fallback.error) {
        throw new Error(fallback.error.message);
      }

      return fallback.data ? toCakeRecord(fallback.data as unknown as CakeRecordRow, value) : null;
    }

    throw new Error(error.message);
  }

  return data ? toCakeRecord(data as unknown as CakeRecordRow, value) : null;
}

export async function saveCakeConfig(input: Partial<CakeConfig>, options: CakePublishOptions = {}): Promise<CakeRecord> {
  const supabase = getSupabaseAdmin();
  const config = normalizeCakeConfig(input);
  const requestedSlug = options.shareSlug?.trim() || buildSlugSeed(config.cakeName, config.occasion);
  const id = crypto.randomUUID();
  const slug = await resolveUniqueSlug(requestedSlug);
  const scheduledDate = typeof options.scheduledRevealAt === 'string' && options.scheduledRevealAt.trim() ? new Date(options.scheduledRevealAt) : null;
  const hasFutureSchedule = scheduledDate instanceof Date && !Number.isNaN(scheduledDate.getTime()) && scheduledDate.getTime() > Date.now();
  const createdAt = new Date().toISOString();
  const insertPayload = {
    id,
    config,
    scheduled_for: hasFutureSchedule ? scheduledDate.toISOString() : null,
    released_at: hasFutureSchedule ? null : createdAt
  };
  const insertColumns = slug ? CAKE_RECORD_SELECT : CAKE_RECORD_SELECT_WITHOUT_SLUG;

  const insertRecord = async (payload: Record<string, unknown>, selectColumns: string) =>
    supabase.from(TABLE_NAME).insert(payload).select(selectColumns).single();

  let { data, error } = await insertRecord(
    slug
      ? {
          ...insertPayload,
          slug
        }
      : insertPayload,
    insertColumns
  );

  if (error && slug && isMissingColumnError(error, 'slug')) {
    ({ data, error } = await insertRecord(insertPayload, CAKE_RECORD_SELECT_WITHOUT_SLUG));
  }

  if (error || !data) {
    throw new Error(error?.message ?? 'Unable to save cake config.');
  }

  return toCakeRecord(data as unknown as CakeRecordRow, slug ?? id);
}

export async function fetchCakeConfig(id: string): Promise<CakeRecord | null> {
  const byId = await fetchCakeConfigByColumn('id', id);

  if (byId) {
    return byId;
  }

  return fetchCakeConfigByColumn('slug', id);
}