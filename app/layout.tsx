import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Fraunces, Space_Grotesk } from 'next/font/google';
import 'react-datepicker/dist/react-datepicker.css';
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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Cakey | Interactive 3D Gift Experience',
    template: '%s | Cakey'
  },
  description: 'A glassmorphic 3D cake studio for custom themes, reveal-ready wishes, and elegant gift links.',
  openGraph: {
    title: 'Cakey | Interactive 3D Gift Experience',
    description: 'A glassmorphic 3D cake studio for custom themes, reveal-ready wishes, and elegant gift links.',
    type: 'website',
    url: '/',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Cakey - Interactive 3D gift experience' }]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cakey | Interactive 3D Gift Experience',
    description: 'A glassmorphic 3D cake studio for custom themes, reveal-ready wishes, and elegant gift links.',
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