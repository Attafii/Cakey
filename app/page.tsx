import type { Metadata } from 'next';
import { StudioScreen } from '../components/studio-screen';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      name: 'Cakey',
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Web',
      url: siteUrl,
      description: 'Create a cake online with Cakey, a 3D birthday cake maker for custom themes, reveal-ready wishes, and shareable celebration links.',
      featureList: [
        'Birthday cake maker',
        'Custom cake themes',
        'Shareable reveal links',
        'Scheduled cake reveals'
      ],
      keywords: 'create a cake online, birthday cake maker, making a birthday cake, custom birthday cake, online cake designer'
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Can I create a birthday cake online with Cakey?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Start from a preset, customize the frosting, candles, topper, and message, then publish a shareable cake link.'
          }
        },
        {
          '@type': 'Question',
          name: 'Is Cakey a good birthday cake maker for fast setups?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Cakey begins with birthday-ready themes so you can make a polished cake page in just a few edits.'
          }
        },
        {
          '@type': 'Question',
          name: 'Can I share a custom cake link?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Cakey generates a clean slugged URL and can schedule the reveal for a later time.'
          }
        }
      ]
    }
  ]
};

export const metadata: Metadata = {
  title: {
    absolute: 'Create a Cake Online | Birthday Cake Maker | Cakey'
  },
  description: 'Design a birthday cake online with 3D presets, custom toppers, and shareable reveal links.',
  keywords: ['create a cake online', 'birthday cake maker', 'making a birthday cake', 'custom birthday cake', 'online cake designer', 'birthday cake reveal'],
  alternates: {
    canonical: '/'
  },
  openGraph: {
    title: 'Create a Cake Online | Birthday Cake Maker | Cakey',
    description: 'Design a birthday cake online with 3D presets, custom toppers, and shareable reveal links.',
    type: 'website',
    url: '/',
    siteName: 'Cakey',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Cakey birthday cake maker' }]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Create a Cake Online | Birthday Cake Maker | Cakey',
    description: 'Design a birthday cake online with 3D presets, custom toppers, and shareable reveal links.',
    images: ['/opengraph-image']
  },
  robots: {
    index: true,
    follow: true
  }
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <StudioScreen />
    </>
  );
}