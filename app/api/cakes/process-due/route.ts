import { NextResponse } from 'next/server';
import { releaseDueCakeConfigs } from '../../../../lib/supabase/scheduler';

export const runtime = 'nodejs';

export async function POST() {
  try {
    const result = await releaseDueCakeConfigs();
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to process scheduled cake deliveries.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}