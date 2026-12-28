import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Fraunces, Space_Grotesk } from 'next/font/google';
import './globals.css';

const display = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '500', '600', '700']
});

const sans = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '700']
});

import { siteUrl } from '../lib/site-url';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'Cakey',
  title: {
    default: 'Cakey | Create a Cake Online',
    template: '%s | Cakey'
  },
  description: 'Design a personalized 3D cake online with Cakey. Choose a theme, editable banner, background and secret wish, then send an unlisted gift link.',
  keywords: ['create a cake online', 'birthday cake maker', 'making a birthday cake', 'custom birthday cake', 'online cake designer', 'cake studio'],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1
    }
  },
  icons: {
    icon: '/icon.svg'
  },
  openGraph: {
    title: 'Cakey | Create a Cake Online',
    description: 'Design a personalized 3D cake online with Cakey. Choose a theme, editable banner, background and secret wish, then send an unlisted gift link.',
    type: 'website',
    url: '/',
    siteName: 'Cakey',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Cakey birthday cake maker' }]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cakey | Create a Cake Online',
    description: 'Design a personalized 3D cake online with Cakey. Choose a theme, editable banner, background and secret wish, then send an unlisted gift link.',
    images: ['/opengraph-image']
  }
};

const themeBootstrap = `(function(){var p;try{p=localStorage.getItem('cakey-ui-theme')}catch(e){};var t=p==='light'||p==='dark'?p:(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t})()`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeBootstrap }} /></head>
      <body>
        <div className="min-h-screen bg-ink text-white">
          {children}
        </div>
      </body>
    </html>
  );
}