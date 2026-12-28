import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShareScreen } from '../../components/share-screen';
import { isGiftKey } from '../../lib/gift-key';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: { absolute: 'A gift for you | Cakey' },
  description: 'Open your private Cakey gift.',
  robots: { index: false, follow: false, noarchive: true },
  openGraph: { title: 'A gift for you | Cakey', description: 'Open your private Cakey gift.', images: [] },
  twitter: { card: 'summary', title: 'A gift for you | Cakey', images: [] },
  referrer: 'no-referrer'
};

export default async function SharePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isGiftKey(id)) notFound();
  return <ShareScreen key={id} giftKey={id} />;
}