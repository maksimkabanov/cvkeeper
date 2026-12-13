import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  // Served under /workplace behind the gateway
  base: "/workplace/",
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
