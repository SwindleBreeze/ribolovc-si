import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The conditions API reads spot coordinates from the YAML content at runtime.
  outputFileTracingIncludes: {
    '/api/conditions': ['./content/**/*'],
  },
  async headers() {
    return [
      {
        // The forecast box is meant to be shown inside other websites.
        source: '/embed/:path*',
        headers: [{ key: 'Content-Security-Policy', value: 'frame-ancestors *' }],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
