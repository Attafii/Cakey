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

export const metadata: Metadata = {
  title: 'Cakey | Interactive 3D Gift Experience',
  description: 'A glassmorphic 3D cake laboratory for custom wishes and blow-to-reveal gifts.'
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