import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return ['/terms-and-conditions', '/tos', '/legal'].map((source) => ({ source, destination: '/terms', permanent: true }));
  },
};

export default nextConfig;
