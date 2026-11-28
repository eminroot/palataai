import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { wardServer } from "./server/index";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), {
    name: "ward-server",
    configureServer(server) { server.middlewares.use(wardServer); },
    configurePreviewServer(server) { server.middlewares.use(wardServer); },
  }],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: { port: 8080, fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.ward-data/**", "**/*.sqlite*"] } },
  preview: { port: 8080 },
  publicDir: mode === "ward-server" ? false : "public",
  // The production image runs the ward server without node_modules, so it carries what it
  // imports (the ward's sample data reaches lucide-react and react through the detections).
  ssr: mode === "ward-server" ? { noExternal: true } : undefined,
  build: {
    // Off in production: source maps would serve the whole original source to every
    // visitor. Kept in development, where they are what makes debugging work.
    sourcemap: mode === "development",
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: mode === "ward-server" ? undefined : {
          vendor: ["react", "react-dom", "react-router-dom"],
          motion: ["framer-motion"],
        },
      },
    },
  },
}));
