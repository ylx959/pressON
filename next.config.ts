import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The dev-tools badge sits on top of the sidebar's account avatar.
  devIndicators: false,
  // The Docker image ships the standalone server (Dockerfile sets STANDALONE=1); `next start` needs the default output.
  ...(process.env.STANDALONE ? { output: 'standalone' as const } : {}),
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
    return [{ source: '/', destination: '/overview', permanent: false }];
  },
};

export default nextConfig;
