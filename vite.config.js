import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // ⚠️ Important: base must start and end correctly
  base: "/password-generator/",   // ← GitHub repo name with slashes

  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",

      includeAssets: [
        "favicon.ico",
        "pwa-192x192.png",
        "pwa-512x512.png"
      ],

      manifest: {
        name: "Password Generator",
        short_name: "PassGen",
        description: "Secure Password Generator PWA",
        theme_color: "#0f172a",
        background_color: "#0f172a",
        display: "standalone",
        start_url: "/password-generator/",
        scope: "/password-generator/",

        icons: [
          {
            src: "/password-generator/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "/password-generator/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      }
    })
  ]
});
