import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/design/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/branding/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" }] },
      { source: "/branding/resume-cover.webp", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/neko/press-sheet.webp", headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" }] },
    ];
  },
  async redirects() {
    return [{ source: "/opengraph-image", destination: "/opengraph-image.png", permanent: true }];
  },
  turbopack: {
    root: __dirname,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
