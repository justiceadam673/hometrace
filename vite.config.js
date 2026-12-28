import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// Runs the same server code locally that Vercel runs from the api folder.
const localApi = () => {
  const use = (server) => {
    server.middlewares.use(async (req, res, next) => {
      const path = req.url.split("?")[0];
      if (path !== "/api" && path !== "/api/media") return next();
      const { app, media } = await import("./server/handler.js");
      return (path === "/api" ? app : media)(req, res);
    });
  };
  return { name: "local-api", configureServer: use, configurePreviewServer: use };
};

export default defineConfig({
  plugins: [
    localApi(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "robots.txt", "apple-touch-icon.png"],
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,webp}"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api/],
      },
      manifest: {
        name: "HomeTrace",
        short_name: "HomeTrace",
        description:
          "Find checked homes and land to rent or buy, and connect with verified agents.",
        theme_color: "#1b10be",
        background_color: "#1b10be",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
