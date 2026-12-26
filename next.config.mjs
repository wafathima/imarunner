/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self'" + (process.env.NEXT_PUBLIC_POSTHOG_HOST ? ` ${process.env.NEXT_PUBLIC_POSTHOG_HOST}` : ""),
      "frame-src https://www.youtube-nocookie.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self' https://accounts.google.com",
    ].join("; "),
  },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Put <title>/<meta>/canonical in the initial <head> for every client (not streamed into <body>),
  // so all search engines and link-preview bots see them without running JavaScript.
  htmlLimitedBots: /.*/,
  serverExternalPackages: ["bullmq", "ioredis", "nodemailer", "bcryptjs"],
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
  // Common addresses people (and tools) guess, sent to the real pages. Query strings such as ?q= are kept.
  async redirects() {
    return [
      { source: "/search", destination: "/running-shoes", permanent: true },
      { source: "/shoes", destination: "/running-shoes", permanent: true },
      { source: "/shop", destination: "/running-shoes", permanent: true },
      { source: "/advisor", destination: "/ai-shoe-advisor", permanent: true },
      { source: "/finder", destination: "/find-shoes", permanent: true },
      { source: "/blog", destination: "/guides", permanent: true },
      { source: "/brand/:slug", destination: "/brands/:slug", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  eslint: { ignoreDuringBuilds: true },
};
export default nextConfig;
