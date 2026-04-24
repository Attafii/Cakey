import cron from 'node-cron';
import { getSupabaseAdmin } from './admin';

const TABLE_NAME = 'cake_configs';

let schedulerStarted = false;
let processing = false;

export async function releaseDueCakeConfigs() {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('id')
    .is('released_at', null)
    .lte('scheduled_for', now);

  if (error) {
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