import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['@langchain/core', 'langsmith'],
};

export default nextConfig;
