import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Smaller HDEV deploy archives (Deploys tab .tar.gz)
  output: "standalone",
  poweredByHeader: false,
  compress: true,
  // Keep native / generated packages out of the Turbopack bundle (Prisma, PDF, crypto).
  serverExternalPackages: [
    "@prisma/client",
    "prisma",
    "bcryptjs",
    "nodemailer",
    "pdfkit",
    "fontkit",
    "linebreak",
    "png-js",
    "sharp",
  ],
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 414, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  experimental: {
    optimizePackageImports: ["@/components/Icons", "@/data/products", "@/data/installments"],
    // HDEV reverse-proxy: Origin (smartlink.rw) may not match x-forwarded-host.
    // Without this, admin Server Actions return 403 "unexpected response".
    serverActions: {
      allowedOrigins: [
        "smartlink.rw",
        "www.smartlink.rw",
        "backend-2.hdevtech.cloud",
        "*.hdevtech.cloud",
      ],
    },
  },
  // Serve runtime uploads from UPLOAD_DIR (not wiped on each HDEV release).
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/uploads/:path*",
          destination: "/api/uploads/:path*",
        },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
      {
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/uploads/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/:all*(svg|jpg|jpeg|png|webp|avif|ico|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
