import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.8.108"],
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
