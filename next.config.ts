import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.8.108"],
  async rewrites() {
    // Installed app enters the home page without a browser redirect.
    return [{ source: "/app-launch", destination: "/" }];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "areestravel-ksa.com" }],
        destination: "https://www.areestravel-ksa.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
