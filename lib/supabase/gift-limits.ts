import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { getSupabaseAdmin } from './admin';

type LimitResult = 'allow' | 'limited' | 'unavailable';

export async function checkGiftLimit(headers: Headers, scope: 'create' | 'read'): Promise<LimitResult> {
  const key = process.env.CAKEY_RATE_KEY;
  // The platform overwrites this header with its verified ingress address.
  // Never use user-supplied X-Forwarded-For on other deployments.
  const fixtureDatabase = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  let loopback = false;
  try {
    loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(fixtureDatabase).hostname);
  } catch {
    // Missing or malformed configuration stays unavailable.
  }
  const local = process.env.NODE_ENV === 'development' && process.env.CAKEY_LOCAL_FIXTURES === '1' && loopback;
  const address = process.env.VERCEL === '1' ? headers.get('x-vercel-forwarded-for')?.trim() : local ? '127.0.0.1' : null;
  if (!key || key.length < 32 || !address || !isIP(address)) return 'unavailable';
  const ip = address.replace(/^::ffff:(?=\d)/i, '').toLowerCase();
  const digest = createHmac('sha256', key).update(ip).digest('hex');
  try {
    const { data, error } = await getSupabaseAdmin().rpc('consume_cakey_quota', { p_scope: scope, p_client_hash: digest });
    return error || typeof data !== 'boolean' ? 'unavailable' : data ? 'allow' : 'limited';
  } catch {
    return 'unavailable';
  }
}