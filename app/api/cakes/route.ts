import { NextResponse } from 'next/server';
import { saveCakeConfig } from '../../../lib/supabase/repository';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const config = body?.config ?? body;
    const record = await saveCakeConfig(config);

    return NextResponse.json(
      {
        id: record.id,
        shareUrl: `/${record.id}`,
        config: record.config
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create cake config.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}