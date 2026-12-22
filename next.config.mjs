/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "plus.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
    ],
  },
  eslint: { ignoreDuringBuilds: true },
  async redirects() {
    return [
      { source: "/ebeveyn-egitimi", destination: "/davranis-egitimi", permanent: true },
      { source: "/ebeveyn-egitimi/:slug*", destination: "/davranis-egitimi", permanent: true },
      { source: "/davranis-programi", destination: "/davranis-egitimi", permanent: true },
    ];
  },
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};
export default nextConfig;
