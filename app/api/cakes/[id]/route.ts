import { NextResponse } from 'next/server';
import { GIFT_RESPONSE_HEADERS } from '../../../../lib/share-contract';
import { checkGiftLimit } from '../../../../lib/supabase/gift-limits';
import { canonicalGiftPhoto } from '../../../../lib/supabase/gift-photo';
import { previewGift, revealGift } from '../../../../lib/supabase/gift-service';
import { findGift, isGiftKey } from '../../../../lib/supabase/repository';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type CakeRoute = { params: Promise<{ id: string }> };

async function respond(request: Request, { params }: CakeRoute, reveal: boolean) {
  const json = (body: object, status: number) => NextResponse.json(body, { status, headers: GIFT_RESPONSE_HEADERS });
  const missing = () => json({ error: 'Gift not found.' }, 404);
  const { id } = await params;
  if (!isGiftKey(id)) return missing();
  try {
    const limit = await checkGiftLimit(request.headers, 'read');
    if (limit === 'limited') return json({ error: 'Please wait a little before reopening this gift.' }, 429);
    if (limit === 'unavailable') return json({ error: 'Gift is temporarily unavailable.' }, 503);
    const gift = await findGift(id);
    if (!gift) return missing();
    const now = Date.now();
    if (!reveal) return json(previewGift(gift, now), 200);
    const unlocked = revealGift(gift, now);
    if (!unlocked) return json(previewGift(gift, now), 423);
    if (unlocked.config.topperMode === 'photo') {
      const photo = await canonicalGiftPhoto(unlocked.config.topperImage, true);
      unlocked.config.topperImage = photo;
      if (photo === null) unlocked.config.topperMode = 'avatar';
    }
    return json(unlocked, 200);
  } catch {
    return json({ error: 'Gift is temporarily unavailable.' }, 503);
  }
}

export function GET(request: Request, context: CakeRoute) {
  return respond(request, context, false);
}

export function POST(request: Request, context: CakeRoute) {
  return respond(request, context, true);
}