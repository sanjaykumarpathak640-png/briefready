import type { NextConfig } from "next";

/**
 * STATIC_EXPORT=1 builds a fully static site (GitHub Pages). The rule engine runs in the
 * browser, so the whole workflow still works; the optional AI check needs a server deploy
 * (Vercel/Netlify) because it uses the /api/review route.
 */
const isStatic = process.env.STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = isStatic
  ? {
      output: "export",
      basePath,
      trailingSlash: true,
      images: { unoptimized: true },
      turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
    }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
    };

export default nextConfig;
