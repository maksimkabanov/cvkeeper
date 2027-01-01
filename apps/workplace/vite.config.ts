import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { localizedPages } from "./localized-pages.ts";

export default defineConfig({
  plugins: [react(), localizedPages()],
  // Served under /workplace behind the gateway
  base: "/workplace/",
  build: {
    // For Sentry; the Dockerfile takes them out of the image, and the scripts do not name them
    sourcemap: "hidden",
    rollupOptions: {
      output: {
        // Everyone downloads the list of the chunks: by default their names tell of the admin pages
        chunkFileNames: "assets/[hash].js",
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "@repo/i18n"],
  },
  server: {
    port: 3003,
    host: true,
    cors: true,
    // Absolute script URLs, so pages proxied through web and the gateway load them from Vite
    origin: "http://localhost:3003",
    hmr: {
      host: "localhost",
      port: 3003,
    },
  },
});
