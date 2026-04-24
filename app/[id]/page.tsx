import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { redirect } from 'next/navigation';
import { ShareScreen } from '../../components/share-screen';
import { fetchCakeConfig } from '../../lib/supabase/repository';

type SharePageProps = {
  params: {
    id: string;
  };
};

const getShareRecord = cache(async (id: string) => {
  return fetchCakeConfig(id).catch(() => null);
});

export async function generateMetadata({ params }: SharePageProps): Promise<Metadata> {
  const record = await getShareRecord(params.id);

  if (!record) {
    return {};
  }

  const cakeName = record.config.cakeName.trim() || 'Shared cake';
  const occasion = record.config.occasion.trim();
  const canonicalId = record.slug || params.id;
  const title = occasion ? `${cakeName} ${occasion} reveal | Cakey` : `${cakeName} reveal | Cakey`;
  const description = `Open the shared cake reveal for ${cakeName}. Blow the candles to unlock the wish and celebrate online with Cakey.`;

  return {
    title: {
      absolute: title
    },
    description,
    keywords: [cakeName, occasion || 'birthday cake reveal', 'shared cake link', 'online cake maker', 'birthday cake reveal'],
    alternates: {
      canonical: `/${canonicalId}`
    },
    openGraph: {
      title,
      description,
      type: 'website',
      url: `/${canonicalId}`,
      siteName: 'Cakey',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: `${cakeName} cake reveal` }]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/opengraph-image']
    },
    robots: {
      index: true,
      follow: true
    }
  };
}

export default async function SharePage({ params }: SharePageProps) {
  const record = await getShareRecord(params.id);

  if (!record) {
    notFound();
  }

  if (record.slug && record.slug !== params.id) {
    redirect(`/${record.slug}`);
  }

  return <ShareScreen initialRecord={record} />;
}