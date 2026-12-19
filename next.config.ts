import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  output: 'standalone',
  basePath: '/platform',
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  experimental: {
    // Transform these barrel imports so only the icons/entrypoints actually used
    // are pulled into the module graph. lucide-react is already covered by Next's
    // built-in defaults; @fluentui/react-icons (a very large barrel) and the
    // @tanstack/* packages are not — this cuts compile time and prevents
    // over-inclusion in route bundles.
    optimizePackageImports: ['@fluentui/react-icons', '@tanstack/react-query', 'lucide-react', 'emoji-picker-react'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      ...(process.env.NODE_ENV !== 'production'
        ? [
            {
              protocol: 'http' as const,
              hostname: '127.0.0.1',
              port: '8001',
            },
            {
              protocol: 'http' as const,
              hostname: 'localhost',
              port: '8001',
            },
          ]
        : []),
      {
        // wger exercise images (exercise DB integration)
        protocol: 'https',
        hostname: 'wger.de',
      }
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
