import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "fs";
import path from "path";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { marketingPageHtml } from "./scripts/marketing-page-html";

const { version } = JSON.parse(
  readFileSync(path.resolve(__dirname, "../../package.json"), "utf-8"),
);

const BRAND_COLOR = "#6366f1";

const STARTUP_VENDOR_CHUNKS: Record<string, string[]> = {
  "vendor-react": ["react", "react-dom", "scheduler", "react-router", "react-router-dom"],
  "vendor-query": ["@tanstack/react-query", "@tanstack/query-core"],
  "vendor-ui": ["@base-ui/react", "@floating-ui", "vaul", "sonner"],
  "vendor-forms": ["zod", "react-hook-form", "@hookform/resolvers"],
  "vendor-i18n": ["i18next", "react-i18next"],
};

function startupVendorChunk(moduleId: string) {
  const normalizedId = moduleId.replaceAll("\\", "/");
  const nodeModulesIndex = normalizedId.lastIndexOf("/node_modules/");
  if (nodeModulesIndex === -1) return undefined;
  const packagePath = normalizedId.slice(nodeModulesIndex + "/node_modules/".length);
  for (const [chunkName, packageNames] of Object.entries(STARTUP_VENDOR_CHUNKS)) {
    if (packageNames.some((packageName) => packagePath === packageName || packagePath.startsWith(`${packageName}/`))) {
      return chunkName;
    }
  }
  return undefined;
}

const CROSS_ORIGIN_ISOLATION_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "credentialless",
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    marketingPageHtml(),
    VitePWA({
      // "prompt" so nothing reloads on its own: a scan session can be running.
      // The existing outdated-version banner is what triggers the reload.
      registerType: "prompt",
      injectRegister: false,
      includeAssets: ["icon/apple-touch-icon.png"],
      manifest: {
        id: "/",
        name: "Mault",
        short_name: "Mault",
        description: "Automated trading card sorting and inventory.",
        start_url: "/app",
        scope: "/",
        display: "standalone",
        theme_color: BRAND_COLOR,
        background_color: BRAND_COLOR,
        icons: [
          { src: "/icon/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icon/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Excludes the 20MB+ onnxruntime .wasm, which is only needed for scanning.
        globPatterns: ["**/*.{js,css}", "index.html"],
        navigateFallback: null,
        directoryIndex: null,
        // Runtime config written by the container at start-up; a precached
        // copy would pin the build's empty placeholder.
        globIgnores: [
          "env.js",
          "share.html",
          "**/sorter-scene-*.js",
          "**/esp32-flasher-*.js",
          "**/milo-sync.worker-*.js",
        ],
        skipWaiting: true,
        clientsClaim: true,
        // Pages load network-first so a reload always gets the deployed
        // index.html (and its new bundle hashes) even while an older worker
        // is still in control; Safari often keeps the old worker for a long
        // time. The precached index.html is only the offline fallback. The
        // function is serialized into sw.js, so it can't use outer values.
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) =>
              request.mode === "navigate" &&
              !/^\/(api|s)\//.test(url.pathname) &&
              !/^\/auth\/mobile-(callback|start)/.test(url.pathname) &&
              !/\/[^/]+\.[^/]+$/.test(url.pathname) &&
              !/[?&](neon_auth_session_verifier|error)=/.test(url.search),
            handler: "NetworkFirst",
            options: {
              cacheName: "pages",
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 20 },
              cacheableResponse: { statuses: [200] },
              precacheFallback: { fallbackURL: "/index.html" },
            },
          },
        ],
      },
    }),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(`${version}`),
    __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: startupVendorChunk,
      },
    },
  },
  envDir: path.resolve(__dirname, "../../"),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    headers: CROSS_ORIGIN_ISOLATION_HEADERS,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
        xfwd: true,
        ws: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: 8080,
    headers: CROSS_ORIGIN_ISOLATION_HEADERS,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3001",
        changeOrigin: true,
        xfwd: true,
        ws: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  optimizeDeps: {
    exclude: ["onnxruntime-web"],
  },
});
