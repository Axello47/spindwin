import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    // The Android app reads this to find updates.
    return [{ source: '/version.json', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }, { key: 'Cache-Control', value: 'no-cache' }] }];
  },
  async redirects() {
    return ['/terms-and-conditions', '/tos', '/legal'].map((source) => ({ source, destination: '/terms', permanent: true }));
  },
};

export default nextConfig;
