import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    /**
     * CarSensor CDNs often time out or throttle the Node image optimizer → floods 500s and freezes navigation.
     * Unoptimized: browser loads URLs directly (same approach as car detail carousel).
     */
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.carsensor.net",
      },
      {
        protocol: "https",
        hostname: "ccsrpcma.carsensor.net",
      },
      {
        protocol: "https",
        hostname: "cs.carsensor.net",
      },
      {
        protocol: "https",
        hostname: "img.carsensor.net",
      },
      {
        protocol: "https",
        hostname: "**.recruit.co.jp",
      },
    ],
  },
  experimental: {
    staleTimes: {
      dynamic: 60,
      static: 3600,
    },
  },
};

export default nextConfig;
