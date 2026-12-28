import { NextResponse } from 'next/server';
import { GIFT_RESPONSE_HEADERS } from '../../../../lib/share-contract';

export function POST() {
  return NextResponse.json({ error: 'This endpoint has been retired.' }, { status: 410, headers: GIFT_RESPONSE_HEADERS });
}

export const GET = POST;