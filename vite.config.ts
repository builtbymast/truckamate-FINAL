import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      devOptions: { enabled: false },
      includeAssets: ["icon-192.png", "icon-512.png"],
      manifest: {
        name: "TruckaMate — Every Truckie's Co-Pilot",
        short_name: "TruckaMate",
        description: "Fatigue hours, rest stops, fuel, weather, load limits and checklists for Aussie truck drivers.",
        theme_color: "#0c1220",
        background_color: "#0c1220",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,ico}"],
        navigateFallback: "/index.html",
        // Never answer an /api/ address with the app shell.
        navigateFallbackDenylist: [/^\/api\//],
        // On one bar of signal, give up on the network after 6s and show the last saved copy
        // instead of a spinner that never ends.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.open-meteo\.com\/.*/,
            handler: "NetworkFirst",
            options: {
              cacheName: "weather",
              networkTimeoutSeconds: 6,
              expiration: { maxAgeSeconds: 3600, maxEntries: 20 },
            },
          },
          {
            urlPattern: /\/api\/fuel\/.*/,
            handler: "NetworkFirst",
            options: {
              cacheName: "fuel",
              networkTimeoutSeconds: 6,
              expiration: { maxAgeSeconds: 3600, maxEntries: 10 },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
    proxy: {
      "/api": { target: "http://localhost:3001", changeOrigin: true },
    },
  },
});
