import type { NextConfig } from 'next';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

const nextConfig: NextConfig = {
  typedRoutes: true,
};

initOpenNextCloudflareForDev();

export default nextConfig;
