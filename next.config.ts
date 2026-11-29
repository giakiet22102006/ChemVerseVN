import type { NextConfig } from "next";

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
  "img-src 'self' data: blob: https://*.blob.vercel-storage.com https://lh3.googleusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://accounts.google.com/gsi/",
  "worker-src 'self' blob:",
  "frame-src 'self' https://accounts.google.com/gsi/",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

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
            key: "Content-Security-Policy",
            value: contentSecurityPolicy,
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
