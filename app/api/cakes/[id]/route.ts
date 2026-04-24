import { NextResponse } from 'next/server';
import { fetchCakeConfig } from '../../../../lib/supabase/repository';

export const runtime = 'nodejs';

type CakeRouteProps = {
  params: {
    id: string;
  };
};

export async function GET(_request: Request, { params }: CakeRouteProps) {
  try {
    const record = await fetchCakeConfig(params.id);

    if (!record) {
      return NextResponse.json({ error: 'Cake config not found.' }, { status: 404 });
    }

    return NextResponse.json({
      ...record,
      shareUrl: `/${record.slug}`
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to fetch cake config.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}