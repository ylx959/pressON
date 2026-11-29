import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Docker image ships the standalone server (see Dockerfile).
  output: 'standalone',
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async redirects() {
    // `/` is reserved for the future marketing page; remove this redirect when it ships.
    return [{ source: '/', destination: '/dashboard', permanent: false }];
  },
};

export default nextConfig;
