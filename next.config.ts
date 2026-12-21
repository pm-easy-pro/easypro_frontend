import type { NextConfig } from "next";

const NOINDEX = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

/** Нэвтрэх, хувийн болон удирдлагын хуудсууд — хайлтын системд оруулахгүй. */
const PRIVATE_PATHS = [
  "/login",
  "/register",
  "/profile/:path*",
  "/my-listings",
  "/post",
  "/post-property",
  "/post-land",
  "/agent/:path*",
  "/dashboard/:path*",
  "/portal/:path*",
];

const nextConfig: NextConfig = {
  // Meta-г үргэлж <head>-д бүрэн өгнө: Viber, Telegram зэрэг апп JS ажиллуулдаггүй.
  htmlLimitedBots: /.*/,
  async headers() {
    return [
      ...PRIVATE_PATHS.map((source) => ({ source, headers: NOINDEX })),
      {
        source: "/:path*",
        has: [{ type: "host" as const, value: "(agent|company|dashboard)\\..*" }],
        headers: NOINDEX,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "shopo.sgp1.cdn.digitaloceanspaces.com",
      },
      {
        protocol: "https",
        hostname: "shopo.sgp1.digitaloceanspaces.com",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
      },
    ],
  },
};

export default nextConfig;
