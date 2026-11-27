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
    // Where the dev server proxies the API to. Defaults to the local stack on
    // port 80; set API_PROXY_TARGET when the backend runs elsewhere.
    const api = process.env.API_PROXY_TARGET ?? "http://localhost";
    return [
      {
        source: "/api/:path*",
        destination: `${api}/api/:path*`,
      },
      {
        source: "/sanctum/:path*",
        destination: `${api}/sanctum/:path*`,
      },
      {
        source: "/auth/discord/:path*",
        destination: `${api}/auth/discord/:path*`,
      },
      {
        source: "/broadcasting/:path*",
        destination: `${api}/broadcasting/:path*`,
      },
    ];
  },
};

export default nextConfig;
