import { notFound } from 'next/navigation';
import { ShareScreen } from '../../components/share-screen';
import { fetchCakeConfig } from '../../lib/supabase/repository';

type SharePageProps = {
  params: {
    id: string;
  };
};

export default async function SharePage({ params }: SharePageProps) {
  try {
    const record = await fetchCakeConfig(params.id);

    if (!record) {
      notFound();
    }

    return <ShareScreen initialRecord={record} />;
  } catch {
    notFound();
  }
}