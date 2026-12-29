import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/design/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/branding/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" }] },
      { source: "/branding/resume-cover.webp", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/branding/resume-134aebb4.webp", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/resume.pdf", headers: [{ key: "X-Robots-Tag", value: "noindex" },{key:"Cache-Control",value:"public, max-age=0, must-revalidate"}] },
      { source: "/neko/press-sheet.webp", headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" }] },
    ];
  },
  async redirects() {
    return [
      { source: "/opengraph-image", destination: "/opengraph-image.png", permanent: true },
      { source: "/parth_goyal_resume.pdf", destination: "/resume.pdf", permanent: true },
      { source: "/branding/resume-cover.webp", destination: "/branding/resume-134aebb4.webp", permanent: false },
      { source: "/branding/resume-628f79b7.webp", destination: "/branding/resume-134aebb4.webp", permanent: false },
    ];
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
