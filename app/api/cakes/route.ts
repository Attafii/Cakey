import { NextResponse } from 'next/server';
import { saveCakeConfig } from '../../../lib/supabase/repository';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const config = body?.config ?? body;
    const record = await saveCakeConfig(config, {
      shareSlug: typeof body?.shareSlug === 'string' ? body.shareSlug : undefined,
      scheduledRevealAt: typeof body?.scheduledRevealAt === 'string' ? body.scheduledRevealAt : null
    });

    return NextResponse.json(
      {
        id: record.id,
        slug: record.slug,
        shareUrl: `/${record.slug}`,
        scheduledFor: record.scheduled_for,
        releasedAt: record.released_at,
        config: record.config
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create cake config.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}