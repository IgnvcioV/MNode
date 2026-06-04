import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "robots.txt"],
      manifest: {
        name: "VendoManager",
        short_name: "VendoManager",
        description: "Gestión de máquinas expendedoras - modo offline",
        theme_color: "#0f172a",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "any",
        categories: ["business", "productivity"],
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2,woff,ttf}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // Estrategias de caché
        runtimeCaching: [
          // API - NetworkFirst con timeout y fallback a cache
          {
            urlPattern: /^https?:\/\/.*\/api\/v2\/dashboard\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "api-dashboard",
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 5, // 5 min
              },
              backgroundSync: {
                name: "sync-pending-ops",
                options: {
                  maxRetentionTime: 24 * 60, // 24h
                },
              },
            },
          },
          // Catálogos - StaleWhileRevalidate (rápido, data semi-estática)
          {
            urlPattern: /^https?:\/\/.*\/api\/v1\/(condominios|productos|auth\/users)\/.*/i,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "api-catalogos",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 30, // 30 min
              },
            },
          },
          // API general - NetworkFirst
          {
            urlPattern: /^https?:\/\/.*\/api\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "api-general",
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 10, // 10 min
              },
            },
          },
          // Imágenes - CacheFirst
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "images",
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 días
              },
            },
          },
          // Fonts - CacheFirst
          {
            urlPattern: /\.(?:woff|woff2|ttf|eot)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "fonts",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 año
              },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
      "/ws": {
        target: "ws://localhost:8000",
        ws: true,
      },
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "react-router-dom"],
          ui: ["lucide-react", "recharts"],
          pwa: ["dexie"],
        },
      },
    },
  },
});
