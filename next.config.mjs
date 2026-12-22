// Güvenlik başlıkları: sayfanın başka sitelerde çerçeve içine alınmasını, tür karıştırmayı ve
// davet bağlantısı gibi adreslerin başka sitelere sızmasını engeller.
const supabase = (process.env.NEXT_PUBLIC_SUPABASE_URL || "https://*.supabase.co").replace(/\/$/, "");
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  `img-src 'self' data: blob: https://images.unsplash.com https://plus.unsplash.com https://images.pexels.com ${supabase}`,
  `media-src 'self' https: blob:`,
  `connect-src 'self' ${supabase} ${supabase.replace("https://", "wss://")}`,
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com",
  "form-action 'self' https://*.iyzipay.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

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
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Davet ve ödeme sayfalarının adresi hiçbir dış siteye gönderilmez, önbelleğe alınmaz.
      { source: "/davet/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "no-store" }] },
      { source: "/panel/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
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
