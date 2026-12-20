import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return ['/guides/:guide', '/bto-projects/tampines-bliss'].map(destination => ({
      source: '/:language(de|fr|es)' + destination,
      destination,
      permanent: true,
    }));
  },
  outputFileTracingIncludes: {
    '/*': ['./data/article-bundles/*.json'],
  },
};

export default nextConfig;
