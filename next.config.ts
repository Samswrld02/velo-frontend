import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactCompiler: true,
  async redirects() {
    return [
      {
        source: "/koppelingen",
        destination: "/integrations",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    if (process.env.NODE_ENV !== "development") {
      return [];
    }
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost/api/:path*",
      },
      {
        source: "/sanctum/:path*",
        destination: "http://localhost/sanctum/:path*",
      },
      {
        source: "/auth/discord/:path*",
        destination: "http://localhost/auth/discord/:path*",
      },
      {
        source: "/broadcasting/:path*",
        destination: "http://localhost/broadcasting/:path*",
      },
    ];
  },
};

export default nextConfig;
