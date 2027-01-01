/**
 * An address with a dot that is no file of ours, such as `/old.html`. `proxy.ts` lets it through as a file, and the page
 * `[locale]` would take its first part for a language: it goes to the page of a missing address instead. Files are
 * looked up before, but for the pictures under `/social`, whose route takes a parameter.
 */
const MISSING_FILE =
  "/:path((?!(?:_next|api|social|workplace|en|es|ru)/).*\\..*)";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // For Sentry; the Dockerfile takes them out of the image.
  productionBrowserSourceMaps: true,
  // Otherwise `next dev` adds a block to AGENTS.md that tells agents to upgrade Next.js
  experimental: { agentUpgrade: false },
  // The tags of a link preview come in the head to everyone: the list of Next.js does not know every messenger, and the
  // one page that asks another service for them (a shared resume) does not wait long.
  htmlLimitedBots: /.*/,
  async headers() {
    return [
      {
        // Scripts are not limited: Next.js puts inline ones into pages that are built ahead, where a nonce cannot go.
        // The gateway adds `frame-ancestors`.
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "base-uri 'none'; object-src 'none'; form-action 'self'",
          },
        ],
      },
      {
        // Cloudflare's Email Address Obfuscation would replace the contact address with "[email protected]" until
        // its script runs; it leaves a page marked no-transform as it is.
        source: "/:locale(en|es|ru)?/:page(privacy|terms|faq|about|business)",
        headers: [{ key: "Cache-Control", value: "no-cache, no-transform" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        // Where password managers send a user to change a saved password
        source: "/.well-known/change-password",
        destination: "/workplace/account",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      // iOS asks for these addresses on a page that links no icon
      {
        source: "/apple-touch-icon:suffix(-precomposed)?.png",
        destination: "/apple-icon.png",
      },

      // In dev the gateway sends /workplace to web, which forwards it to the
      // Vite dev server of workplace: first Vite's own scripts and styles,
      {
        source: "/@vite/:path*",
        destination: "http://localhost:3003/@vite/:path*",
      },
      {
        source: "/@react-refresh",
        destination: "http://localhost:3003/@react-refresh",
      },
      {
        source: "/src/:path*",
        destination: "http://localhost:3003/src/:path*",
      },
      {
        source: "/node_modules/:path*",
        destination: "http://localhost:3003/node_modules/:path*",
      },

      // then the app itself
      {
        source: "/workplace",
        destination: "http://localhost:3003/workplace/",
      },
      {
        source: "/workplace/:path*",
        destination: "http://localhost:3003/workplace/:path*",
      },
      {
        source: "/:locale/workplace",
        destination: "http://localhost:3003/workplace/",
      },
      {
        source: "/:locale/workplace/:path*",
        destination: "http://localhost:3003/workplace/:path*",
      },

      ...["es", "ru"].map((locale) => ({
        source: MISSING_FILE,
        has: [{ type: "header", key: "accept-language", value: `${locale}.*` }],
        destination: `/${locale}/:path`,
      })),
      { source: MISSING_FILE, destination: "/en/:path" },
    ];
  },
};

export default nextConfig;
