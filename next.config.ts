import type { NextConfig } from 'next';
import { LEGACY_PROJECT_SLUG_REDIRECTS } from './lib/project-slug-redirects';

const nextConfig: NextConfig = {
  reactStrictMode: true,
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
    '/*': ['./data/article-bundles/*.json'],
  },
};

export default nextConfig;
