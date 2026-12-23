/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  distDir: process.env.WORKSPHERE_NEXT_DIST_DIR || ".next",
  async rewrites() {
    const backend = (process.env.WORKSPHERE_API_URL || "http://localhost:4000").replace(/\/$/, "");
    return [{ source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` }];
  },
};
module.exports = nextConfig;
