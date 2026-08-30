/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      // Служебные скрипты и стили Vite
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

      // Основные правила проксирования приложений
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
    ];
  },
};

export default nextConfig;
