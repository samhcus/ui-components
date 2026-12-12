import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",

  // Remote image hosts allowed through next/image. Unsplash serves the free
  // editorial photography used in the writing posts.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },

  async redirects() {
    return [
      // The component library is a separate application. Keep old personal-site
      // entry points as external redirects; never render its catalog here.
      { source: "/ui", destination: "https://ui.samhc.us", permanent: false },
      { source: "/components", destination: "https://ui.samhc.us", permanent: false },
      { source: "/examples/dynamic-toolbar", destination: "https://ui.samhc.us/examples/dynamic-toolbar", permanent: false },
      { source: "/examples/reading-gif-panel", destination: "https://ui.samhc.us/examples/reading-gif-panel", permanent: false },
      // The /writing index folded into the homepage writing section (the "More"
      // full-page view). Individual posts still live at /writing/<slug>.
      { source: "/writing", destination: "/#writing", permanent: false },
      // Keep links to the former cat-post slug working after the rename.
      { source: "/writing/i-love-my-cats", destination: "/writing/chi-chi-woto", permanent: false },
      { source: "/writing/chi-chi-woto-woto", destination: "/writing/chi-chi-woto", permanent: false },
    ];
  },

  async headers() {
    return [
      { source: "/(.*)", headers: [{ key: "X-Frame-Options", value: "DENY" }] },
      // Opaque sandbox documents need CORS for the original font files.
      { source: "/_next/static/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "X-DNS-Prefetch-Control", value: "off" },
        ],
      },
    ];
  },
};

export default nextConfig;
