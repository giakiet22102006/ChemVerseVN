import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  output: "standalone",
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async rewrites() {
    return [
      {
        source: "/favicon.ico",
        destination: "/icon",
      },
      {
        source: "/.well-known/mcp",
        destination: "/api/v1/mcp",
      },
      {
        source: "/.well-known/mcp.json",
        destination: "/api/v1/mcp",
      },
      {
        source: "/api/mcp",
        destination: "/api/v1/mcp",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Vary",
            value: "Accept",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
          {
            key: "RateLimit-Limit",
            value: "120",
          },
          {
            key: "RateLimit-Remaining",
            value: "119",
          },
          {
            key: "RateLimit-Reset",
            value: "60",
          },
          {
            key: "RateLimit-Policy",
            value: "120;w=60",
          },
          {
            key: "X-RateLimit-Limit",
            value: "120",
          },
          {
            key: "X-RateLimit-Remaining",
            value: "119",
          },
          {
            key: "X-RateLimit-Reset",
            value: "60",
          },
          {
            key: "X-API-Version",
            value: "1.0",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
