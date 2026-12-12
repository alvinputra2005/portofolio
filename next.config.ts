import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  async headers() {
    return [{
      source: "/images/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=300" }],
    }];
  },
  reactStrictMode: true,
  devIndicators: false,
  experimental: {
    agentUpgrade: false,
    proxyClientMaxBodySize: 21 * 1024 * 1024,
  },
};

export default nextConfig;
