import cron from 'node-cron';
import { getSupabaseAdmin } from './admin';

const TABLE_NAME = 'cake_configs';
const MISSING_COLUMN_ERROR_CODE = '42703';
const MISSING_COLUMN_PATTERN = /column\s+([^.]+)\.([a-z0-9_]+)\s+does not exist/i;

let schedulerStarted = false;
let processing = false;

function isMissingColumnError(error: unknown, columnName: string) {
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

  if (!message || (candidate.code && candidate.code !== MISSING_COLUMN_ERROR_CODE)) {
    return false;
  }

  const match = message.match(MISSING_COLUMN_PATTERN);

  return Boolean(match && match[2].toLowerCase() === columnName.toLowerCase());
}

export async function releaseDueCakeConfigs() {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('id')
    .is('released_at', null)
    .lte('scheduled_for', now);

  if (error) {
    if (isMissingColumnError(error, 'released_at')) {
      return { processed: 0 };
    }

    throw new Error(error.message);
  }

  const ids = (data ?? []).map((entry) => entry.id);

  if (ids.length === 0) {
    return { processed: 0 };
  }

  const { error: updateError } = await supabase
    .from(TABLE_NAME)
    .update({ released_at: now })
    .in('id', ids)
    .is('released_at', null);

  if (updateError) {
    if (isMissingColumnError(updateError, 'released_at')) {
      return { processed: 0 };
    }

    throw new Error(updateError.message);
  }

  return { processed: ids.length };
}

export function ensureCakeDeliveryScheduler() {
  if (schedulerStarted || process.env.NODE_ENV === 'test' || process.env.NEXT_PHASE === 'phase-production-build') {
    return;
  }

  schedulerStarted = true;

  cron.schedule(
    '*/1 * * * *',
    () => {
      if (processing) {
        return;
      }

      processing = true;

      void releaseDueCakeConfigs()
        .catch(() => undefined)
        .finally(() => {
          processing = false;
        });
    },
    {
      timezone: 'UTC'
    }
  );
}