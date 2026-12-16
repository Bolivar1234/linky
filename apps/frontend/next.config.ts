import { withSentryConfig } from '@sentry/nextjs';
import type { NextConfig } from 'next';

// Public host that serves uploaded assets. Read at build time; staging value
// is the default so a later move to another asset host is config only.
const assetsHost =
  process.env.NEXT_PUBLIC_ASSETS_HOST || 'assets.linky.qwntik.com';

const nextConfig: NextConfig = {
  ...(process.env.LINKY_STANDALONE === '1' && { output: 'standalone' }),
  transpilePackages: [
    '@trylinky/ui',
    '@trylinky/common',
    '@trylinky/seo',
    '@trylinky/db',
  ],
  // Full Cache Components / PPR: the public page shell prerenders, cached
  // data ('use cache' in page-actions) serves from cache, and only dynamic
  // Suspense-wrapped subtrees render per request.
  cacheComponents: true,
  // Middleware handles the signed-out root before profile routing.
  rewrites: async () => [
    {
      source: '/sitemap.xml',
      destination: `${process.env.NEXT_PUBLIC_MARKETING_URL}/i/sitemap.xml`,
    },
    {
      source: '/llms.txt',
      destination: `${process.env.NEXT_PUBLIC_MARKETING_URL}/i/llms.txt`,
    },
    {
      source: '/pricing.md',
      destination: `${process.env.NEXT_PUBLIC_MARKETING_URL}/i/pricing.md`,
    },
    {
      source: '/i/:path*',
      destination: `${process.env.NEXT_PUBLIC_MARKETING_URL}/i/:path*`,
    },
  ],
  redirects: async () => [
    {
      source: '/pricing',
      destination: '/i/pricing',
      permanent: true,
    },
    {
      source: '/i/learn/what-is-glow',
      destination: '/i/learn/what-is-abtme',
      permanent: true,
    },
    {
      source: '/i/learn/is-glow-free',
      destination: '/i/learn/is-abtme-free',
      permanent: true,
    },
    {
      source: '/i/learn/what-is-linky',
      destination: '/i/learn/what-is-abtme',
      permanent: true,
    },
    {
      source: '/i/learn/is-linky-free',
      destination: '/i/learn/is-abtme-free',
      permanent: true,
    },
  ],
  pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
  logging: {
    fetches: {
      fullUrl: true,
      hmrRefreshes: true,
    },
  },
  sassOptions: {
    silenceDeprecations: ['legacy-js-api'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: assetsHost,
        port: '',
      },
      {
        protocol: 'https',
        hostname: 'cdn.dev.glow.as',
        port: '',
      },
      {
        protocol: 'https',
        hostname: 'cdn.glow.as',
        port: '',
      },
      {
        protocol: 'https',
        hostname: 'cdn.dev.lin.ky',
        port: '',
      },
      {
        protocol: 'https',
        hostname: 'cdn.lin.ky',
        port: '',
      },
    ],
  },
};

export default withSentryConfig(nextConfig, {
  org: 'hyperdusk',
  project: 'glow',
  silent: false,
  sourcemaps: {
    disable: true,
    deleteSourcemapsAfterUpload: true,
  },
});
