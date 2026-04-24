import { normalizeCakeConfig } from '../cake-config';
import { buildSlugSeed, slugifyText } from '../slug';
import { getSupabaseAdmin } from './admin';
import { ensureCakeDeliveryScheduler } from './scheduler';
import type { CakeConfig, CakePublishOptions, CakeRecord } from '../types';

const TABLE_NAME = 'cake_configs';
const MISSING_COLUMN_ERROR_CODE = '42703';
const MISSING_COLUMN_PATTERN = /column\s+([^.]+)\.([a-z0-9_]+)\s+does not exist/i;

type CakeRecordShape = {
  includeSlug: boolean;
  includeReleasedAt: boolean;
};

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

function buildCakeRecordSelect(shape: CakeRecordShape) {
  return [
    'id',
    shape.includeSlug ? 'slug' : null,
    'config',
    'created_at',
    'scheduled_for',
    shape.includeReleasedAt ? 'released_at' : null
  ]
    .filter((column): column is string => typeof column === 'string')
    .join(', ');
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

async function fetchCakeConfigByColumn(column: 'id' | 'slug', value: string, shape: CakeRecordShape = { includeSlug: true, includeReleasedAt: true }): Promise<CakeRecord | null> {
  const supabase = getSupabaseAdmin();
  const selectColumns = buildCakeRecordSelect(shape);

  const { data, error } = await supabase.from(TABLE_NAME).select(selectColumns).eq(column, value).maybeSingle();

  if (error) {
    if (shape.includeSlug && isMissingColumnError(error, 'slug')) {
      if (column === 'slug') {
        return null;
      }

      return fetchCakeConfigByColumn(column, value, { ...shape, includeSlug: false });
    }

    if (shape.includeReleasedAt && isMissingColumnError(error, 'released_at')) {
      return fetchCakeConfigByColumn(column, value, { ...shape, includeReleasedAt: false });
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
  const scheduledDate = typeof options.scheduledRevealAt === 'string' && options.scheduledRevealAt.trim() ? new Date(options.scheduledRevealAt) : null;
  const hasFutureSchedule = scheduledDate instanceof Date && !Number.isNaN(scheduledDate.getTime()) && scheduledDate.getTime() > Date.now();
  const createdAt = new Date().toISOString();
  const releasedAt = hasFutureSchedule ? null : createdAt;

  async function attemptSave(shape: CakeRecordShape): Promise<CakeRecord> {
    const slug = shape.includeSlug ? await resolveUniqueSlug(requestedSlug) : null;
    const canPersistSlug = shape.includeSlug && slug !== null;
    const nextShape: CakeRecordShape = {
      includeSlug: canPersistSlug,
      includeReleasedAt: shape.includeReleasedAt
    };

    const payload: Record<string, unknown> = {
      id,
      config,
      scheduled_for: hasFutureSchedule ? scheduledDate?.toISOString() ?? null : null
    };

    if (canPersistSlug && slug) {
      payload.slug = slug;
    }

    if (shape.includeReleasedAt) {
      payload.released_at = releasedAt;
    }

    const { data, error } = await supabase.from(TABLE_NAME).insert(payload).select(buildCakeRecordSelect(nextShape)).single();

    if (error) {
      if (canPersistSlug && isMissingColumnError(error, 'slug')) {
        return attemptSave({ includeSlug: false, includeReleasedAt: shape.includeReleasedAt });
      }

      if (shape.includeReleasedAt && isMissingColumnError(error, 'released_at')) {
        return attemptSave({ includeSlug: canPersistSlug, includeReleasedAt: false });
      }

      throw new Error(error.message);
    }

    if (!data) {
      throw new Error('Unable to save cake config.');
    }

    return toCakeRecord(data as unknown as CakeRecordRow, slug ?? id);
  }

  return attemptSave({ includeSlug: true, includeReleasedAt: true });
}

export async function fetchCakeConfig(id: string): Promise<CakeRecord | null> {
  const byId = await fetchCakeConfigByColumn('id', id);

  if (byId) {
    return byId;
  }

  return fetchCakeConfigByColumn('slug', id);
}