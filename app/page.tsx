import type { Metadata } from 'next';
import { StudioScreen } from '../components/studio-screen';

import { siteUrl } from '../lib/site-url';

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      name: 'Cakey',
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Web',
      url: siteUrl,
      description: 'Cakey is an online 3D cake maker for birthdays, anniversaries, graduations and seasonal gifts. Customize colors, candles, a name or photo banner, scenery and a hidden message, then send an unlisted link.',
      featureList: [
        'Birthday cake maker',
        'Custom cake themes and scene backgrounds',
        'Personalized name, photo and celebration banner',
        'Optional confetti and fireworks',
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
            text: 'Yes. Start with a preset, customize the frosting, candles, topper and message, then generate a shareable cake link.'
          }
        },
        {
          '@type': 'Question',
          name: 'Is Cakey a good birthday cake maker for fast setups?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The birthday-ready themes let you make a polished gift in just a few edits.'
          }
        },
        {
          '@type': 'Question',
          name: 'Can I share a custom cake link?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Cakey generates a private, random link that is not indexed. Anyone with the link can view the gift after any scheduled reveal time, so share it only with your intended recipients.'
          }
        },
        { '@type': 'Question', name: 'Does scheduling send the gift automatically?', acceptedAnswer: { '@type': 'Answer', text: 'No. Scheduling controls when the surprise unlocks. You still need to send the private link yourself.' } },
        { '@type': 'Question', name: 'Does the recipient need a microphone or a 3D-capable device?', acceptedAnswer: { '@type': 'Answer', text: 'No. The recipient can tap to open the wish without a microphone. If 3D is unavailable, Cakey provides an illustrated cake preview.' } }
      ]
    }
  ]
};

export const metadata: Metadata = {
  title: {
    absolute: 'Create a Cake Online | Birthday Cake Maker | Cakey'
  },
  description: 'Design a personalized 3D birthday or anniversary cake online. Customize your banner, candles, background and hidden wish, then send an unlisted surprise link.',
  keywords: ['create a cake online', 'birthday cake maker', 'making a birthday cake', 'custom birthday cake', 'online cake designer', 'birthday cake reveal'],
  alternates: {
    canonical: '/'
  },
  openGraph: {
    title: 'Create a Cake Online | Birthday Cake Maker | Cakey',
    description: 'Design a personalized 3D birthday or anniversary cake online. Customize your banner, candles, background and hidden wish, then send an unlisted surprise link.',
    type: 'website',
    url: '/',
    siteName: 'Cakey',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Cakey birthday cake maker' }]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Create a Cake Online | Birthday Cake Maker | Cakey',
    description: 'Design a personalized 3D birthday or anniversary cake online. Customize your banner, candles, background and hidden wish, then send an unlisted surprise link.',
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <StudioScreen />
    </>
  );
}