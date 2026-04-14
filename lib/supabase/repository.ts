import { normalizeCakeConfig } from '@/lib/cake-config';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { CakeConfig, CakeRecord } from '@/lib/types';

const TABLE_NAME = 'cake_configs';

export async function saveCakeConfig(input: Partial<CakeConfig>): Promise<CakeRecord> {
  const supabase = getSupabaseAdmin();
  const config = normalizeCakeConfig(input);
  const id = crypto.randomUUID();

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({ id, config })
    .select('id, config, created_at')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Unable to save cake config.');
  }

  return data as CakeRecord;
}

export async function fetchCakeConfig(id: string): Promise<CakeRecord | null> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('id, config, created_at')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data ? (data as CakeRecord) : null;
}