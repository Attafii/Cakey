import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Keep an active local preview intact while verifying its successor.
  ...(process.env.CAKEY_LOCAL_BUILD === 'sticky-preview' ? { distDir: '.next-sticky' } : {}),
  outputFileTracingRoot: fileURLToPath(new URL('.', import.meta.url)),
  async headers() {
    return [{
      source: '/:id([a-zA-Z0-9_-]+)',
      headers: [
        { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }
      ]
    }];
  },
  async redirects() {
    return [
      {
        source: '/index',
        destination: '/',
        permanent: true
      },
      {
        source: '/home',
        destination: '/',
        permanent: true
      },
      {
        source: '/home/',
        destination: '/',
        permanent: true
      }
    ];
  }
};

export default nextConfig;