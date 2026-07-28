import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(self), microphone=(), geolocation=(self)',
  },
  // HSTS only meaningful behind TLS — Nginx in front sets this in prod too.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
];

// Server-side URL used to proxy /api and /uploads when Next.js is hit directly
// (i.e. no nginx in front). Falls back to the public URL, then to a sensible
// dev default. Browsers never see this — they hit the Next.js origin.
const API_PROXY_TARGET =
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  `http://127.0.0.1:${process.env.API_PORT || 4000}`;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: { bodySizeLimit: '15mb' },
  },
  images: {
    remotePatterns: [
      // Allow images from the API origin (uploads served via @nestjs/serve-static).
      ...(process.env.NEXT_PUBLIC_API_URL
        ? [{ protocol: new URL(process.env.NEXT_PUBLIC_API_URL).protocol.replace(':', ''), hostname: new URL(process.env.NEXT_PUBLIC_API_URL).hostname }]
        : []),
      { protocol: 'http', hostname: 'localhost' },
    ],
  },
  async rewrites() {
    // Proxy uploaded files (served by @nestjs/serve-static at /uploads) so that
    // <img src="/uploads/..."> works whether or not nginx is in front. The
    // API endpoints are proxied too, so the same-origin setup works without
    // requiring NEXT_PUBLIC_API_URL to be baked into the build.
    return [
      { source: '/uploads/:path*', destination: `${API_PROXY_TARGET}/uploads/:path*` },
      { source: '/api/:path*', destination: `${API_PROXY_TARGET}/api/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Service-Worker-Allowed', value: '/' },
          { key: 'Cache-Control', value: 'no-cache' },
        ],
      },
      {
        source: '/:path*',
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
