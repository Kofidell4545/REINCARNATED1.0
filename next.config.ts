import type { NextConfig } from "next";

const securityHeaders = [
  // Never let the browser guess a file's type
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Don't leak full URLs (order pages, etc.) to other sites
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The shop and admin can't be embedded in someone else's page (clickjacking)
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Features the site never uses are switched off
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  // HTTPS only, once live on the real domain (ignored over plain http)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // AVIF is ~20–50% smaller than JPEG/WebP at the same visual quality; WebP is the fallback.
    formats: ["image/avif", "image/webp"],
    // 75 for small images (cards, thumbnails), 85 for large ones (hero, product gallery).
    qualities: [75, 85],
    // Optimised images are cached for a week. Admin uploads get unique file names, so they never go stale.
    minimumCacheTTL: 60 * 60 * 24 * 7,
    // Product photos in production (Vercel Blob)
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Brand and campaign images: cache for a day, refresh quietly in the background for a week
        source: "/:dir(brand|studio|hero)/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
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
