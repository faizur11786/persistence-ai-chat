import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: false,
  images: {
    remotePatterns: [
      {
        hostname: "grand-mandrill-585.convex.cloud",
      },
    ],
  },
};

export default nextConfig;
