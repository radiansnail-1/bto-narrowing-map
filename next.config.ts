import type { NextConfig } from 'next';
import { LEGACY_PROJECT_SLUG_REDIRECTS } from './lib/project-slug-redirects';

const ARTICLE_BUNDLE_FILES = ['./data/article-bundles/*.json'];
const ASSET_CACHE_CONTROL = 'public, max-age=86400, stale-while-revalidate=604800';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/map/:path*',
        headers: [{ key: 'Cache-Control', value: ASSET_CACHE_CONTROL }],
      },
      {
        source: '/amenities/:path*',
        headers: [{ key: 'Cache-Control', value: ASSET_CACHE_CONTROL }],
      },
    ];
  },
  async redirects() {
    return [
      ...['/guides/:guide', '/bto-projects/tampines-bliss'].map(destination => ({
        source: '/:language(de|fr|es)' + destination,
        destination,
        permanent: true,
      })),
      ...LEGACY_PROJECT_SLUG_REDIRECTS.map(([legacySlug, canonicalSlug]) => ({
        source: `/bto-projects/${legacySlug}`,
        destination: `/bto-projects/${canonicalSlug}`,
        permanent: true,
      })),
    ];
  },
  outputFileTracingIncludes: {
    '/_not-found': ARTICLE_BUNDLE_FILES,
    '/sitemap.xml': ARTICLE_BUNDLE_FILES,
    '/guides': ARTICLE_BUNDLE_FILES,
    '/guides/**': ARTICLE_BUNDLE_FILES,
    '/bto-projects/**': ARTICLE_BUNDLE_FILES,
    '/zh': ARTICLE_BUNDLE_FILES,
    '/zh/**': ARTICLE_BUNDLE_FILES,
    '/zh-Hans/**': ARTICLE_BUNDLE_FILES,
    '/ms': ARTICLE_BUNDLE_FILES,
    '/ms/**': ARTICLE_BUNDLE_FILES,
    '/ta': ARTICLE_BUNDLE_FILES,
    '/ta/**': ARTICLE_BUNDLE_FILES,
    '/[language]/**': ARTICLE_BUNDLE_FILES,
  },
};

export default nextConfig;
