import { notFound } from 'next/navigation';
import { redirect } from 'next/navigation';
import { ShareScreen } from '../../components/share-screen';
import { fetchCakeConfig } from '../../lib/supabase/repository';

type SharePageProps = {
  params: {
    id: string;
  };
};

export default async function SharePage({ params }: SharePageProps) {
  const record = await fetchCakeConfig(params.id).catch(() => null);

  if (!record) {
    notFound();
  }

  if (record.slug && record.slug !== params.id) {
    redirect(`/${record.slug}`);
  }

  return <ShareScreen initialRecord={record} />;
}