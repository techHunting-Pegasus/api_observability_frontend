/**
 * Security headers for every page. They cost nothing at runtime and block
 * clickjacking (the dashboard inside someone else's iframe), MIME sniffing
 * and leaking full URLs to other sites.
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/**
 * These tabs moved inside a user (/projects/:id/users/:userKey/...).
 * Old bookmarks open the users list, or the same user's playbacks.
 */
const movedTabs = [
  { source: "/projects/:projectId/player/users/:userKey", destination: "/projects/:projectId/users/:userKey/player" },
  { source: "/projects/:projectId/crashes", destination: "/projects/:projectId" },
  { source: "/projects/:projectId/:tab(logs|analytics|performance|player|debug)/:rest*", destination: "/projects/:projectId" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Do not advertise the framework in responses.
  poweredByHeader: false,
  async redirects() {
    return movedTabs.map((tab) => ({ ...tab, permanent: false }));
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
