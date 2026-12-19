import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@devsamp/ui-web",
    "@devsamp/shared",
    "@devsamp/types",
    "@devsamp/config",
    "@devsamp/validation",
    "@devsamp/api-client",
  ],
};

export default nextConfig;
