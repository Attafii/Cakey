import { normalizeCakeConfig } from '../cake-config';
import { buildSlugSeed, slugifyText } from '../slug';
import { getSupabaseAdmin } from './admin';
import { ensureCakeDeliveryScheduler } from './scheduler';
import type { CakeConfig, CakePublishOptions, CakeRecord } from '../types';

const TABLE_NAME = 'cake_configs';

ensureCakeDeliveryScheduler();

async function resolveUniqueSlug(baseValue: string) {
  const supabase = getSupabaseAdmin();
  const seed = slugifyText(baseValue, 'cakey');

  let candidate = seed;
  let suffix = 2;

  while (true) {
    const { data, error } = await supabase.from(TABLE_NAME).select('id').eq('slug', candidate).maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      return candidate;
    }

    candidate = `${seed}-${suffix}`;
    suffix += 1;
  }
}

async function fetchCakeConfigByColumn(column: 'id' | 'slug', value: string): Promise<CakeRecord | null> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('id, slug, config, created_at, scheduled_for, released_at')
    .eq(column, value)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data ? (data as CakeRecord) : null;
}

export async function saveCakeConfig(input: Partial<CakeConfig>, options: CakePublishOptions = {}): Promise<CakeRecord> {
  const supabase = getSupabaseAdmin();
  const config = normalizeCakeConfig(input);
  const requestedSlug = options.shareSlug?.trim() || buildSlugSeed(config.cakeName, config.occasion);
  const slug = await resolveUniqueSlug(requestedSlug);
  const scheduledDate = typeof options.scheduledRevealAt === 'string' && options.scheduledRevealAt.trim() ? new Date(options.scheduledRevealAt) : null;
  const hasFutureSchedule = scheduledDate instanceof Date && !Number.isNaN(scheduledDate.getTime()) && scheduledDate.getTime() > Date.now();
  const createdAt = new Date().toISOString();

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({
      id: crypto.randomUUID(),
      slug,
      config,
      scheduled_for: hasFutureSchedule ? scheduledDate.toISOString() : null,
      released_at: hasFutureSchedule ? null : createdAt
    })
    .select('id, slug, config, created_at, scheduled_for, released_at')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Unable to save cake config.');
  }

  return data as CakeRecord;
}

export async function fetchCakeConfig(id: string): Promise<CakeRecord | null> {
  const byId = await fetchCakeConfigByColumn('id', id);

  if (byId) {
    return byId;
  }

  return fetchCakeConfigByColumn('slug', id);
}