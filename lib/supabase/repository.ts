import { isGiftKey } from '../gift-key';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { normalizeCakeConfig } from '../cake-config';
import type { CakeConfig } from '../types';
import { getSupabaseAdmin } from './admin';

const TABLE = 'cake_configs';
const TOKEN = /^g_[a-zA-Z0-9_-]{32}$/;

export type StoredGift = { config: CakeConfig; scheduledFor: string | null };
export { isGiftKey };
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function saveGift(config: CakeConfig, scheduledFor: string | null) {
  const supabase = getSupabaseAdmin();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const key = 'g_' + randomBytes(24).toString('base64url');
    const id = randomUUID();
    const { error } = await supabase.from(TABLE).insert({
      id,
      slug: id,
      config,
      scheduled_for: scheduledFor,
      released_at: scheduledFor ? null : new Date().toISOString(),
      share_token_hash: hashToken(key)
    });
    if (!error) return { key, scheduledFor };
    if (error.code !== '23505') break;
  }
  throw new Error('Unable to publish gift');
}

export async function findGift(key: string): Promise<StoredGift | null> {
  if (!isGiftKey(key)) return null;
  const supabase = getSupabaseAdmin();
  const read = async (column: 'id' | 'slug' | 'share_token_hash', value: string) => {
    const match = supabase.from(TABLE).select('config, scheduled_for').eq(column, value);
    const { data, error } = await (column === 'share_token_hash' ? match : match.is('share_token_hash', null)).maybeSingle();
    if (error) throw new Error('Unable to read gift');
    return data ? {
      config: normalizeCakeConfig(data.config && typeof data.config === 'object' ? data.config : {}),
      scheduledFor: data.scheduled_for
    } : null;
  };
  if (TOKEN.test(key)) {
    const gift = await read('share_token_hash', hashToken(key));
    if (gift) return gift;
  }
  // Historical URLs remain valid. The NULL condition excludes every new gift.
  return (await read('id', key)) ?? read('slug', key);
}