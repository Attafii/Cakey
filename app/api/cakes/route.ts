import { NextResponse } from 'next/server';
import { GIFT_RESPONSE_HEADERS } from '../../../lib/share-contract';
import { checkGiftLimit } from '../../../lib/supabase/gift-limits';
import { GiftInputError, readGiftBody, validateGiftInput } from '../../../lib/supabase/gift-validation';
import { canonicalGiftPhoto } from '../../../lib/supabase/gift-photo';
import { saveGift } from '../../../lib/supabase/repository';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const json = (body: object, status: number) => NextResponse.json(body, { status, headers: GIFT_RESPONSE_HEADERS });
  try {
    const input = validateGiftInput(await readGiftBody(request));
    const limit = await checkGiftLimit(request.headers, 'create');
    if (limit === 'limited') return json({ error: 'Gift publishing is limited. Please try again later.' }, 429);
    if (limit === 'unavailable') return json({ error: 'Gift publishing is temporarily unavailable. Your draft is still here.' }, 503);
    if (input.config.topperMode === 'photo') {
      const photo = await canonicalGiftPhoto(input.config.topperImage);
      if (!photo) return json({ error: 'That photo could not be opened. Please choose another JPEG.' }, 400);
      input.config.topperImage = photo;
    }
    const gift = await saveGift(input.config, input.scheduledFor);
    return json({ id: gift.key, shareUrl: '/' + gift.key, scheduledFor: gift.scheduledFor }, 201);
  } catch (error) {
    if (error instanceof GiftInputError) return json({ error: error.message }, error.status);
    return json({ error: 'Unable to publish your gift right now. Your draft is still here.' }, 503);
  }
}