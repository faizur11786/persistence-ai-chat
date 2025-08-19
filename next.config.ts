import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: false,
  images: {
    remotePatterns: [
      {
        hostname: process.env.NEXT_PUBLIC_CONVEX_URL!.replace("https://", ""),
      },
    ],
  },
};

export default nextConfig;
