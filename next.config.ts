import type { NextConfig } from "next";

type ImagesConfig = NonNullable<NextConfig["images"]>;
type RemotePattern = Exclude<NonNullable<ImagesConfig["remotePatterns"]>[number], URL>;

// Product photos are served from the public `product-images` bucket.
function supabaseImagePatterns(): RemotePattern[] {
  const patterns: RemotePattern[] = [
    {
      protocol: "https",
      hostname: "*.supabase.co",
      port: "",
      pathname: "/storage/v1/object/public/**",
      search: "",
    },
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl) {
    try {
      const url = new URL(supabaseUrl);
      if (!url.hostname.endsWith(".supabase.co")) {
        // Custom domain or local Supabase (http://127.0.0.1:54321).
        patterns.push({
          protocol: url.protocol === "http:" ? "http" : "https",
          hostname: url.hostname,
          port: url.port,
          pathname: "/storage/v1/object/public/**",
          search: "",
        });
      }
    } catch {
      // An invalid URL is reported by the Supabase client helpers at runtime.
    }
  }

  return patterns;
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Dev only: lets http://127.0.0.1:3000 work as well as localhost (local
  // Supabase also runs on 127.0.0.1, so the two get mixed up easily).
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: supabaseImagePatterns(),
    // Local Supabase runs on 127.0.0.1, which Next.js blocks by default.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
