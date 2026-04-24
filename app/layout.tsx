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

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'Cakey',
  title: {
    default: 'Cakey | Create a Cake Online',
    template: '%s | Cakey'
  },
  description: 'Create a cake online with Cakey, a 3D birthday cake maker for custom themes, reveal-ready wishes, and shareable celebration links.',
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
    description: 'Create a cake online with Cakey, a 3D birthday cake maker for custom themes, reveal-ready wishes, and shareable celebration links.',
    type: 'website',
    url: '/',
    siteName: 'Cakey',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Cakey birthday cake maker' }]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cakey | Create a Cake Online',
    description: 'Create a cake online with Cakey, a 3D birthday cake maker for custom themes, reveal-ready wishes, and shareable celebration links.',
    images: ['/opengraph-image']
  }
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <div className="min-h-screen bg-ink text-white">
          {children}
        </div>
      </body>
    </html>
  );
}