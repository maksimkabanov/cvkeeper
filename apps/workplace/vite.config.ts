import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  // Префикс приложения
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
    // Принудительно заставляем Vite отдавать полный URL для своих скриптов
    origin: "http://localhost:3003",
    hmr: {
      host: "localhost",
      port: 3003,
    },
  },
});
